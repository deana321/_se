import { BrowserRouter, Route, Routes } from "react-router-dom";
import PublicDesktop from "./pages/PublicDesktop";
import Login from "./pages/Login";
import PrivateDesktop from "./pages/PrivateDesktop";

export default function App() {
  return (
    <div className="min-h-screen w-screen overflow-x-hidden">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicDesktop />} />
          <Route path="/login" element={<Login />} />
          <Route path="/desk" element={<PrivateDesktop />} />
          <Route path="*" element={<PublicDesktop />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}
