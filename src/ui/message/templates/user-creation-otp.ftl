<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Your Account - Connectify</title>
    <link href="https://fonts.googleapis.com/css2?family=Rubik:wght@300;400;500;600;700&display=swap" rel="stylesheet">
</head>
<body style="margin: 0; padding: 0; font-family: 'Rubik', sans-serif; background-color: #f8fafc;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background: linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%); padding: 40px 20px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 480px; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 32px rgba(77, 79, 179, 0.12);">
                    <!-- Header with Logo -->
                    <tr>
                        <td style="padding: 40px 40px 24px 40px; text-align: center; background: linear-gradient(135deg, #4D4FB3 0%, #516FD3 50%, #629DEF 100%); border-radius: 16px 16px 0 0;">
                            <!-- Connectify Logo Representation -->
                            <div style="margin-bottom: 16px;">
                                <svg width="64" height="64" viewBox="0 0 1024 1024" style="filter: drop-shadow(0 2px 8px rgba(0,0,0,0.2));">
                                    <circle cx="512" cy="512" r="400" fill="rgba(255,255,255,0.15)"/>
                                    <circle cx="512" cy="512" r="280" fill="rgba(255,255,255,0.2)"/>
                                    <circle cx="512" cy="512" r="160" fill="rgba(255,255,255,0.95)"/>
                                    <path d="M512 380c-72.8 0-132 59.2-132 132s59.2 132 132 132 132-59.2 132-132-59.2-132-132-132zm0 220c-48.5 0-88-39.5-88-88s39.5-88 88-88 88 39.5 88 88-39.5 88-88 88z" fill="#4D4FB3"/>
                                </svg>
                            </div>
                            <h1 style="margin: 0; font-family: 'Rubik', sans-serif; font-size: 28px; font-weight: 700; color: #ffffff; letter-spacing: -0.5px;">
                                Connectify
                            </h1>
                            <p style="margin: 8px 0 0 0; font-size: 14px; color: rgba(255,255,255,0.85); font-weight: 400;">
                                Connect. Communicate. Collaborate.
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Welcome Message -->
                    <tr>
                        <td style="padding: 32px 40px 16px 40px; text-align: center;">
                            <h2 style="margin: 0; font-family: 'Rubik', sans-serif; font-size: 22px; font-weight: 600; color: #1e293b;">
                                Verify Your Email
                            </h2>
                        </td>
                    </tr>
                    
                    <!-- Body -->
                    <tr>
                        <td style="padding: 0 40px 24px 40px;">
                            <p style="margin: 0 0 16px 0; font-family: 'Rubik', sans-serif; font-size: 15px; line-height: 1.7; color: #475569;">
                                Hello <strong style="color: #1e293b;">${userName!""}</strong>,
                            </p>
                            <p style="margin: 0; font-family: 'Rubik', sans-serif; font-size: 15px; line-height: 1.7; color: #475569;">
                                Welcome to Connectify! To complete your registration and start connecting with others, please use the verification code below:
                            </p>
                        </td>
                    </tr>
                    
                    <!-- OTP Code -->
                    <tr>
                        <td style="padding: 0 40px 24px 40px;">
                            <div style="background: linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%); border: 2px solid #c7d2fe; border-radius: 12px; padding: 28px; text-align: center;">
                                <p style="margin: 0 0 8px 0; font-family: 'Rubik', sans-serif; font-size: 11px; font-weight: 600; color: #6366f1; text-transform: uppercase; letter-spacing: 2px;">
                                    Verification Code
                                </p>
                                <p style="margin: 0; font-family: 'Rubik', sans-serif; font-size: 40px; font-weight: 700; color: #4D4FB3; letter-spacing: 10px;">
                                    ${otpCode}
                                </p>
                            </div>
                        </td>
                    </tr>
                    
                    <!-- Expiry Notice -->
                    <tr>
                        <td style="padding: 0 40px 24px 40px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #fef3c7; border-radius: 8px;">
                                <tr>
                                    <td style="padding: 12px 16px;">
                                        <table role="presentation" cellspacing="0" cellpadding="0">
                                            <tr>
                                                <td style="padding-right: 10px; vertical-align: middle;">
                                                    <span style="font-size: 18px;">⏱️</span>
                                                </td>
                                                <td style="vertical-align: middle;">
                                                    <p style="margin: 0; font-family: 'Rubik', sans-serif; font-size: 13px; color: #92400e;">
                                                        This code expires in <strong>${expiryMinutes!10} minutes</strong>
                                                    </p>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    
                    <!-- Security Notice -->
                    <tr>
                        <td style="padding: 0 40px 32px 40px;">
                            <p style="margin: 0; font-family: 'Rubik', sans-serif; font-size: 13px; line-height: 1.6; color: #64748b;">
                                If you didn't create a Connectify account, you can safely ignore this email. Someone may have entered your email by mistake.
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="padding: 24px 40px; background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); border-radius: 0 0 16px 16px; border-top: 1px solid #e2e8f0;">
                            <p style="margin: 0 0 8px 0; font-family: 'Rubik', sans-serif; font-size: 13px; color: #64748b; text-align: center;">
                                Need help? Contact us at <a href="mailto:${supportEmail!"support@connectify.com"}" style="color: #4D4FB3; text-decoration: none; font-weight: 500;">${supportEmail!"support@connectify.com"}</a>
                            </p>
                            <p style="margin: 0; font-family: 'Rubik', sans-serif; font-size: 12px; color: #94a3b8; text-align: center;">
                                © ${.now?string("yyyy")} Connectify. All rights reserved.
                            </p>
                        </td>
                    </tr>
                </table>
                
                <!-- Bottom Links -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 480px; margin-top: 24px;">
                    <tr>
                        <td style="text-align: center;">
                            <p style="margin: 0; font-family: 'Rubik', sans-serif; font-size: 12px; color: #94a3b8;">
                                <a href="#" style="color: #64748b; text-decoration: none;">Privacy Policy</a>
                                <span style="margin: 0 8px;">•</span>
                                <a href="#" style="color: #64748b; text-decoration: none;">Terms of Service</a>
                                <span style="margin: 0 8px;">•</span>
                                <a href="#" style="color: #64748b; text-decoration: none;">Unsubscribe</a>
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
