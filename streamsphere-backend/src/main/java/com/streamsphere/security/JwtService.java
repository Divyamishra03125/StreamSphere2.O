package com.streamsphere.security;

import com.streamsphere.config.JwtProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Date;
import java.util.HexFormat;
import java.util.Map;

@Service
public class JwtService {

    private final JwtProperties jwtProperties;
    private final SecretKey signingKey;

    public JwtService(JwtProperties jwtProperties) {
        this.jwtProperties = jwtProperties;
        byte[] raw = jwtProperties.getSecret().getBytes(StandardCharsets.UTF_8);
        if (raw.length < 32) {
            raw = sha256Bytes(jwtProperties.getSecret());
        }
        this.signingKey = Keys.hmacShaKeyFor(raw);
    }

    public String generateAccessToken(String email, String role) {
        return generateAccessToken(email, role, 1);
    }

    public String generateAccessToken(String email, String role, int tokenVersion) {
        Instant now = Instant.now();
        Instant exp = now.plusMillis(jwtProperties.getAccessTokenExpirationMs());
        return Jwts.builder()
                .subject(email)
                .claims(Map.of("role", role, "tv", tokenVersion))
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp))
                .signWith(signingKey)
                .compact();
    }

    public int extractTokenVersion(String token) {
        Number claim = extractAllClaims(token).get("tv", Number.class);
        return claim != null ? claim.intValue() : 1;
    }

    public String generatePlaybackToken(Long assetId, String email) {
        Instant now = Instant.now();
        Instant exp = now.plusMillis(Math.min(jwtProperties.getAccessTokenExpirationMs(), 1800_000L));
        return Jwts.builder()
                .subject(email != null ? email : "anonymous")
                .claims(Map.of("assetId", assetId, "purpose", "stream"))
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp))
                .signWith(signingKey)
                .compact();
    }

    public boolean validatePlaybackToken(String token, Long assetId) {
        try {
            Claims claims = extractAllClaims(token);
            String purpose = claims.get("purpose", String.class);
            Number claimAssetId = claims.get("assetId", Number.class);
            return "stream".equals(purpose)
                    && claimAssetId != null
                    && claimAssetId.longValue() == assetId
                    && claims.getExpiration().after(new Date());
        } catch (Exception ex) {
            return false;
        }
    }

    public String extractSubject(String token) {
        return extractAllClaims(token).getSubject();
    }

    public boolean isTokenValid(String token, UserDetails userDetails) {
        String subject = extractSubject(token);
        return subject != null
                && subject.equalsIgnoreCase(userDetails.getUsername())
                && extractAllClaims(token).getExpiration().after(new Date());
    }

    public String hashToken(String rawToken) {
        return HexFormat.of().formatHex(sha256Bytes(rawToken));
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private byte[] sha256Bytes(String value) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
