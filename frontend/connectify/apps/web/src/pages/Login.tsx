import {useState} from "react";

import {LoginForm} from "@/components/LoginForm.tsx";
import {SignupForm} from "@/components/SignupForm.tsx";

export function Login() {

    const [isLogin, setIsLogin] = useState<boolean>(true);
    const commonClass="flex flex-row items-center  pb-2 pt-2 pl-10 pr-10 cursor-pointer text-sm";
    const activeTabClass = commonClass+" border-solid border-b-1 border-[#00A3FF] bg-[#0A101A] text-white ";
    const inactiveTabClass = commonClass+" bg-[#0E141E]";

    return (
        <div className={"flex items-center space-around justify-center w-screen h-screen bg-[#070D17]"}>
            <div className={"flex items-center justify-center w-1/2"}>side poster</div>
            <div className={"flex w-1/2 items-center justify-center  h-screen"}>
                <div className={"flex  h-screen w-full max-w-md flex-col justify-center gap-4"}>
                    <div className={"flex flex-col pb-4"}>
                        <p className={"text-2xl text-left font-bold"}>Welcome back</p>
                        <p className={"text-sm text-left font-light"}>Sign in to continue your account</p>
                    </div>
                    <div className={"flex flex-row items-start"}>
                        <div
                            className={`${isLogin ? activeTabClass : inactiveTabClass} rounded-l-sm`}
                            onClick={() => setIsLogin(true)}
                        >
                            Sign In
                        </div>
                        <div
                            className={`${isLogin ? inactiveTabClass : activeTabClass} rounded-r-sm`}
                            onClick={() => setIsLogin(false)}
                        >
                            Sign Up
                        </div>
                    </div>

                    {isLogin ? <LoginForm/> : <SignupForm/>}
                </div>
            </div>
        </div>
    );
}