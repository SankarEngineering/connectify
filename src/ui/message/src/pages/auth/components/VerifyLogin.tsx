import { useState } from 'react';
import { loginClasses } from '../class';
import { userManagementApi } from '../../../api/apiConfig';
import appLogo from "@/assets/app.svg";
import Alert from '../../../components/Alert';


interface VerifyLoginProps {
    email: string;
    onBack: () => void;
}

export default function VerifyLogin({ email, onBack }: VerifyLoginProps) {
    const [otp, setOtp] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [showError, setShowError] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const verifyOtp = async () => {
        if (!otp.trim()) return;
        
        setIsLoading(true);
        setShowError(false);
        
        try {
            const response = await userManagementApi.activateAccount({ otp: otp, email: email });
            console.log(response);
            if (response.status === 'success') {
                setShowSuccess(true);
                setTimeout(() => {
                    onBack(); // Go to login page after verification
                }, 2000);
            }
        } catch (error) {
            console.error(error);
            setErrorMessage('Invalid verification code. Please try again.');
            setShowError(true);
        } finally {
            setIsLoading(false);
        }
    };

    const resendActivationCode = async () => {
        setIsLoading(true);
        setShowError(false);
        try{
            const response = await userManagementApi.resendActivateOtp({ email: email });
        }
        finally {
            setIsLoading(false);
        }
    };
    return (
        <div>
            {showSuccess && <Alert message="Account verified! Redirecting to login..." type="success" />}
            {showError && <Alert message={errorMessage} type="error" />}
            
            <div className={loginClasses.container}>
                <div className={loginClasses.headerWrapper}>
                    <img alt="Connectify" src={appLogo} className={loginClasses.logo} />
                    <h2 className={loginClasses.title}>Verify your email</h2>
                </div>

                <div className={loginClasses.formWrapper}>
                    <div className="text-center mb-6">
                        <div className="w-16 h-16 mx-auto mb-4 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center">
                            <svg className="w-8 h-8 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            We've sent a verification code to
                        </p>
                        <p className="font-semibold text-gray-900 dark:text-white mt-1">
                            {email}
                        </p>
                    </div>

                    <div className='flex flex-col gap-4'>

                    
                    <div className={loginClasses.formGroup}>
                        <label htmlFor="otp" className={loginClasses.label}>
                            Verification Code
                        </label>
                        <input
                            id="otp"
                            type="text"
                            placeholder="Enter the 6-digit code"
                            className={loginClasses.input}
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            maxLength={6}
                        />
                    </div>

                    <button
                        type="button"
                        className={loginClasses.button}
                        onClick={verifyOtp}
                        disabled={isLoading || !otp.trim()}
                    >
                        {isLoading ? 'Verifying...' : 'Verify Account'}
                    </button>
                    </div>

                    <p className={loginClasses.footer}>
                        Didn't receive the code?{' '}
                        <a onClick={resendActivationCode} className={loginClasses.footerLink}>
                            Resend code
                        </a>
                    </p>

                    <p className={loginClasses.footer}>
                        <a className={loginClasses.footerLink} onClick={onBack}>
                            ← Back to Login
                        </a>
                    </p>
                </div>
            </div>
        </div>
    );
}