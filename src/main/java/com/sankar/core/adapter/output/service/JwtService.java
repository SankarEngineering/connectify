package com.sankar.core.adapter.output.service;

import com.sankar.core.domain.dto.response.UserLoginResponse;
import com.sankar.core.domain.port.output.JwtServicePort;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;

@Component
public class JwtService implements JwtServicePort {

    @Value("${auth.token.secret}")
    private String SECRET;


    public static final String ORGANIZATION_CLAIM = "organization";
    private static final String TOKEN_TYPE_CLAIM = "tokenType";
    private static final String ACCESS_TOKEN_TYPE = "access";
    private static final String REFRESH_TOKEN_TYPE = "refresh";

    public String getAccessToken(String email) { // Use email as username
        Map<String, Object> claims = new HashMap<>();
        claims.put(TOKEN_TYPE_CLAIM, ACCESS_TOKEN_TYPE);
        return createToken(claims, email, TimeUnit.MINUTES.toMillis(30));
    }

    public String getAccessToken(String email, String organization) { // Use email as username
        Map<String, Object> claims = new HashMap<>();
        claims.put(TOKEN_TYPE_CLAIM, ACCESS_TOKEN_TYPE);
        claims.put(ORGANIZATION_CLAIM, organization);
        return createToken(claims, email, TimeUnit.MINUTES.toMillis(30));
    }

    public String getRefreshToken(String email) { // Use email as username
        Map<String, Object> claims = new HashMap<>();
        claims.put(TOKEN_TYPE_CLAIM, REFRESH_TOKEN_TYPE);
        long millis = TimeUnit.DAYS.toMillis(1);
        return createToken(claims, email, millis);
    }

    private String createToken(Map<String, Object> claims,
                               String email,
                               Long duration) {

        return Jwts.builder()
                .setClaims(claims)
                .setSubject(email)
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + duration))
                .signWith(getSignKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    private Key getSignKey() {
        byte[] keyBytes = Decoders.BASE64.decode(SECRET);
        return Keys.hmacShaKeyFor(keyBytes);
    }

    public String extractUsername(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    @Override
    public LocalDateTime extractExpiration(String token) {
        Date date = extractClaim(token, Claims::getExpiration);
        return LocalDateTime.ofInstant(date.toInstant(), ZoneId.systemDefault());
    }

    public String extractEmail(String token) {
        if (token == null || token.trim().isEmpty()) {
            throw new IllegalArgumentException("Token cannot be null or empty");
        }
        try {
            return extractClaim(token, Claims::getSubject);
        } catch (Exception e) {
            throw new IllegalArgumentException("Failed to extract email from token: " + e.getMessage(), e);
        }
    }

    public <T> T extractClaim(String token, Function<Claims, T> claimsResolver) {
        final Claims claims = extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getSignKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    private Boolean isTokenExpired(String token) {
        return extractExpiration(token).isBefore(LocalDateTime.now());
    }

    public Boolean validateToken(String token, UserDetails userDetails) {
        final String username = extractUsername(token);
        return (username.equals(userDetails.getUsername()) && !isTokenExpired(token));
    }

    /**
     * Validates that the token is an ACCESS token (not a refresh token)
     * This prevents refresh tokens from being used as access tokens
     */
    public Boolean isAccessToken(String token) {
        try {
            String tokenType = extractClaim(token, claims -> claims.get(TOKEN_TYPE_CLAIM, String.class));
            return ACCESS_TOKEN_TYPE.equals(tokenType);
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * Validates that the token is a REFRESH token
     * Used only at the refresh endpoint
     */
    public Boolean isRefreshToken(String token) {
        try {
            String tokenType = extractClaim(token, claims -> claims.get(TOKEN_TYPE_CLAIM, String.class));
            return REFRESH_TOKEN_TYPE.equals(tokenType);
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * Validates an access token for API authentication
     * Rejects refresh tokens
     */
    public Boolean validateAccessToken(String token, UserDetails userDetails) {
        return validateToken(token, userDetails) && isAccessToken(token);
    }


    @Override
    public UserLoginResponse getTokens(String email) {
        String token = getAccessToken(email);
        String refreshToken = getRefreshToken(email);
        LocalDateTime date = extractExpiration(token);
        return new UserLoginResponse(token, refreshToken, date);
    }

    @Override
    public UserLoginResponse getTokens(String email, String organization) {
        String token = getAccessToken(email, organization);
        String refreshToken = getRefreshToken(email);
        LocalDateTime date = extractExpiration(token);
        return new UserLoginResponse(token, refreshToken, date);
    }

    @Override
    public boolean isValidRefreshToken(String token) {
        return !isTokenExpired(token) && isRefreshToken(token);
    }

    @Override
    public String getAccessTokenByRefreshToken(String token) {
        if (!isTokenExpired(token) && isRefreshToken(token)) {
            return getAccessToken(extractEmail(token));
        }
        return null;
    }

    @Override
    public String extractOrganization(String token) {
        return null;
    }
}