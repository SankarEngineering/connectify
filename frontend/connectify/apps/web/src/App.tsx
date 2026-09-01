import {BrowserRouter, Route, Routes, Navigate} from "react-router";
import {Login} from "@/pages/Login.tsx";

export function App() {
    return (
       <BrowserRouter>
           <div>
               <Routes>
                   {/* Public */}
                   <Route path="/login" element={<Login />} />

                   {/*/!* Protected *!/*/}
                   {/*<Route element={<AuthGuard />}>*/}
                   {/*    <Route path="/" element={<Dashboard />} />*/}
                   {/*</Route>*/}

                   {/* Unknown route */}
                   <Route path="*" element={<Navigate to="/" replace />} />
               </Routes>
           </div>
       </BrowserRouter>
    )
}
