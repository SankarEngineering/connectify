package com.sankar.core.adapter.output.service;

import com.resend.Resend;
import com.resend.services.emails.model.CreateEmailOptions;
import com.resend.services.emails.model.CreateEmailResponse;
import com.sankar.core.domain.port.output.EmailPort;
import freemarker.template.Template;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.ui.freemarker.FreeMarkerTemplateUtils;
import org.springframework.web.servlet.view.freemarker.FreeMarkerConfigurer;

import java.util.HashMap;
import java.util.Map;

@Component
public class ResendEmailService implements EmailPort {

    private static final String API_KEY = "re_YZDW6Z9d_879VzL6FvucebUjzZv7KW8G3";
    private static final String FROM_EMAIL = "Acme <onboarding@resend.dev>";
    private static final String SUPPORT_EMAIL = "support@resend.dev";
    private static final int OTP_EXPIRY_MINUTES = 10;

    private final FreeMarkerConfigurer freemarkerConfigurer;

    public ResendEmailService(FreeMarkerConfigurer freemarkerConfigurer) {
        this.freemarkerConfigurer = freemarkerConfigurer;
    }

    @Async
    @Override
    public void sendUserCreationEmail(String email, String userName, int randomSixDigit) {
        try {
            Resend resend = new Resend(API_KEY);

            Map<String, Object> model = new HashMap<>();
            model.put("userName", userName);
            model.put("otpCode", String.format("%06d", randomSixDigit));
            model.put("expiryMinutes", OTP_EXPIRY_MINUTES);
            model.put("supportEmail", SUPPORT_EMAIL);

            Template template = freemarkerConfigurer
                    .getConfiguration()
                    .getTemplate("user-creation.ftl");
            String html = FreeMarkerTemplateUtils
                    .processTemplateIntoString(template, model);

            CreateEmailOptions params = CreateEmailOptions.builder()
                    .from(FROM_EMAIL)
                    .to("sankar.work.email@gmail.com")//only forward to this mail for now
                    .subject("Verify Your Connectify Account")
                    .html(html)
                    .replyTo(SUPPORT_EMAIL)
                    .build();

            CreateEmailResponse data = resend.emails().send(params);
        } catch (Exception e) {
            throw new RuntimeException("Failed to send user creation email", e);
        }
    }

    @Async
    @Override
    public void sendResetPasswordEmail(String email, String userName, int randomSixDigit) {
        try {
            Resend resend = new Resend(API_KEY);

            Map<String, Object> model = new HashMap<>();
            model.put("userName", userName);
            model.put("otpCode", String.format("%06d", randomSixDigit));
            model.put("expiryMinutes", OTP_EXPIRY_MINUTES);
            model.put("supportEmail", SUPPORT_EMAIL);

            Template template = freemarkerConfigurer
                    .getConfiguration()
                    .getTemplate("password-reset-otp.ftl");
            String html = FreeMarkerTemplateUtils
                    .processTemplateIntoString(template, model);

            CreateEmailOptions params = CreateEmailOptions.builder()
                    .from(FROM_EMAIL)
                    .to("sankar.work.email@gmail.com")
                    .subject("Reset Your Connectify Password")
                    .html(html)
                    .replyTo(SUPPORT_EMAIL)
                    .build();

            CreateEmailResponse data = resend.emails().send(params);
        } catch (Exception e) {
            throw new RuntimeException("Failed to send password reset email", e);
        }
    }
}