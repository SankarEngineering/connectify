package com.sankar.core.config;

import com.sankar.core.storage.RustFsStorageAdapter;
import com.sankar.core.storage.StorageAdapter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;
import java.util.Properties;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@Slf4j
public class SecurityConfig {

    private final CustomOAuth2UserService customOAuth2UserService;
    private final SessionAuthenticationFilter sessionAuthenticationFilter;
    private final RlsContextFilter rlsContextFilter;
    private final OAuth2LoginSuccessHandler oauth2LoginSuccessHandler;

    public SecurityConfig(CustomOAuth2UserService customOAuth2UserService,
                          SessionAuthenticationFilter sessionAuthenticationFilter,
                          RlsContextFilter rlsContextFilter,
                          OAuth2LoginSuccessHandler oauth2LoginSuccessHandler) {
        this.customOAuth2UserService = customOAuth2UserService;
        this.sessionAuthenticationFilter = sessionAuthenticationFilter;
        this.rlsContextFilter = rlsContextFilter;
        this.oauth2LoginSuccessHandler = oauth2LoginSuccessHandler;
    }

    @Value("${frontend.url}")
    String frontendUrl;

    @Value("${email.password}")
    String emailPassword;

    @Value("${rustfs.endpoint}")
    String rustfsEndpoint;

    @Value("${rustfs.public-endpoint:}")
    String rustfsPublicEndpoint;

    @Value("${rustfs.access-key}")
    String rustfsAccessKey;

    @Value("${rustfs.secret-key}")
    String rustfsSecretKey;

    @Value("${rustfs.bucket}")
    String rustfsBucket;

    @Value("${spring.mail.host}")
    String mailHost;

    @Value("${spring.mail.port}")
    int mailPort;

    @Value("${spring.mail.username:}")
    String mailUsername;

    @Value("${spring.mail.properties.mail.smtp.auth:true}")
    boolean mailSmtpAuth;

    @Value("${spring.mail.properties.mail.smtp.starttls.enable:true}")
    boolean mailStartTls;



    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // SPA is same-origin via the Vite/static proxy. Session cookie is HttpOnly +
                // SameSite=Lax. CSRF is disabled because the browser never sends the cookie
                // cross-site; do not switch the cookie to SameSite=None.
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/error").permitAll()
                        .requestMatchers("/actuator/health").permitAll()
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/swagger-ui/index.html").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/v3/api-docs").permitAll()
                        .requestMatchers("/swagger-resources/**", "/webjars/**").permitAll()
                        .requestMatchers("/ws/**", "/ws/chat/**").authenticated()
                        // Auth endpoints - allow unauthenticated access
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers(
                                "/",
                                "/index.html",
                                "/favicon.ico",
                                "/vite.svg",
                                "/assets/**",
                                "/logout"
                        ).permitAll()
                        .anyRequest().authenticated()
                )
                .oauth2Login(oauth2 ->
                        oauth2.userInfoEndpoint(userInfo ->
                                        userInfo.userService(customOAuth2UserService))
                                .successHandler(oauth2LoginSuccessHandler)
                )
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                )
                .sessionManagement(sm -> sm
                        .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                        .sessionFixation().changeSessionId()
                )
                .logout(logout ->
                        logout
                                .invalidateHttpSession(true)
                                .clearAuthentication(true)
                                .logoutSuccessUrl(frontendUrl)
                                .deleteCookies("JSESSIONID").permitAll()
                )
                // Add session authentication filter before UsernamePasswordAuthenticationFilter
                .addFilterBefore(sessionAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                // Add RLS context filter after session authentication
                .addFilterAfter(rlsContextFilter, SessionAuthenticationFilter.class);

        return http.build();
    }

    /**
     * SessionAuthenticationFilter and RlsContextFilter are {@code @Component}s, so Spring Boot would
     * also register them as plain servlet filters that run *before* the Spring Security chain. That
     * outer run marks the request as already filtered (OncePerRequestFilter), and the security chain
     * then resets the SecurityContext, so the in-chain copy never sets the Authentication and every
     * session-authenticated request to a protected endpoint fails with 401. Disabling the automatic
     * registration keeps them exclusively inside the chain, in the order declared above.
     */
    @Bean
    public FilterRegistrationBean<SessionAuthenticationFilter> sessionAuthenticationFilterRegistration(
            SessionAuthenticationFilter filter) {
        FilterRegistrationBean<SessionAuthenticationFilter> registration = new FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    public FilterRegistrationBean<RlsContextFilter> rlsContextFilterRegistration(RlsContextFilter filter) {
        FilterRegistrationBean<RlsContextFilter> registration = new FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        String cleanFrontendUrl = frontendUrl != null ? frontendUrl.trim() : "";
        // Browsers (and Vite) may use localhost or 127.0.0.1; treat them as the same SPA origin.
        java.util.LinkedHashSet<String> origins = new java.util.LinkedHashSet<>();
        if (!cleanFrontendUrl.isEmpty()) {
            origins.add(cleanFrontendUrl);
            if (cleanFrontendUrl.contains("://localhost")) {
                origins.add(cleanFrontendUrl.replace("://localhost", "://127.0.0.1"));
            } else if (cleanFrontendUrl.contains("://127.0.0.1")) {
                origins.add(cleanFrontendUrl.replace("://127.0.0.1", "://localhost"));
            }
        }
        configuration.setAllowedOrigins(List.copyOf(origins));
        log.info("CORS allowed origins (FRONTEND_URL): {}", origins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("Authorization", "Set-Cookie"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);

        log.info("CORS configuration registered for all endpoints");
        return source;
    }

    @Bean
    public JavaMailSender getJavaMailSender() {
        JavaMailSenderImpl mailSender = new JavaMailSenderImpl();
        mailSender.setHost(mailHost);
        mailSender.setPort(mailPort);
        mailSender.setUsername(mailUsername);
        mailSender.setPassword(emailPassword);
        Properties props = mailSender.getJavaMailProperties();
        props.put("mail.transport.protocol", "smtp");
        props.put("mail.smtp.auth", String.valueOf(mailSmtpAuth));
        props.put("mail.smtp.starttls.enable", String.valueOf(mailStartTls));
        props.put("mail.debug", "true");
        return mailSender;
    }

    @Bean
    public StorageAdapter storageAdapter() {
        return new RustFsStorageAdapter(rustfsEndpoint, rustfsPublicEndpoint, rustfsAccessKey, rustfsSecretKey, rustfsBucket);
    }

}

