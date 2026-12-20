import { BrowserRouter, Route, Routes } from "react-router-dom";
import Login from "./pages/user-login/Login.jsx";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { PublicRoute, ProtectedRoute } from "./protected.jsx";
import Home from "./components/layout/homePage.jsx";
import UserDetails from "./components/layout/userDetails.jsx";
import Status from "./pages/statusSection/status.jsx";
import Setting from "./pages/SettingSection/setting.jsx";
import AllMediaPage from "./pages/mediaSection/AllMediaPage.jsx";
import Call from "./pages/calls/Call.jsx";
import HelpPage from "./components/info/helpPage.jsx";
import useUserStore from "./store/useUserStore.js";
import { useEffect, useRef } from "react";
import {
  disconnectSocket,
  initializeSocket,
  reconnectSocket,
} from "./services/chatService.js";
import GetStarted from "./pages/helpPage/get_started.jsx";
import Security from "./pages/helpPage/Security.jsx";
import ChatMedia from "./pages/helpPage/chat-media.jsx";
import Privacy from "./components/info/privacy.jsx";
import ContactSupport from "./components/info/contact-support.jsx";

import useThemeStore from "./store/themeStore.js";
import useServerStatusStore from "./store/serverStatusStore.js";
import ServerOfflinePage from "./components/common/ServerOfflinePage.jsx";
import axiosInstance from "./services/url.services.js";
import { ensureUserKeysSynced } from "./utils/cryptoUtils.js";

const App = () => {
  const { user } = useUserStore();
  const { setUser, initSocketListener, cleanup } = useUserStore();
  const { theme } = useThemeStore();
  const serverStatus = useServerStatusStore((state) => state.status);
  const startMonitoring = useServerStatusStore((state) => state.startMonitoring);
  const stopMonitoring = useServerStatusStore((state) => state.stopMonitoring);
  const appShellRef = useRef(null);

  const isServerUnavailable =
    serverStatus === "offline" || serverStatus === "degraded";

  useEffect(() => {
    startMonitoring();
    return () => {
      stopMonitoring();
    };
  }, [startMonitoring, stopMonitoring]);

  useEffect(() => {
    const handleRecovered = () => {
      toast.success("Back online — connected to server", {
        toastId: "server-recovered",
      });
      if (useUserStore.getState().user?._id) {
        reconnectSocket();
      }
    };

    window.addEventListener("server_recovered", handleRecovered);
    return () => {
      window.removeEventListener("server_recovered", handleRecovered);
    };
  }, []);

  useEffect(() => {
    const shell = appShellRef.current;
    if (!shell) return;
    if (isServerUnavailable) {
      shell.setAttribute("inert", "");
    } else {
      shell.removeAttribute("inert");
    }
  }, [isServerUnavailable]);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      document.documentElement.setAttribute("data-theme", "light");
    }
  }, [theme]);

  useEffect(() => {
    if (user?._id) {
      initializeSocket();
      setUser(user);
      initSocketListener();
      ensureUserKeysSynced(user, axiosInstance);
    }

    return () => {
      cleanup();
      disconnectSocket();
    };
  }, [user, setUser, initSocketListener, cleanup]);

  return (
    <>
      <div ref={appShellRef} className="h-full w-full">
        <ToastContainer position="top-right" autoClose={3000} />
        <BrowserRouter>
          <Routes>
            <Route element={<PublicRoute />}>
              <Route path="/user-login" element={<Login />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Home />} />
              <Route path="/user-profile" element={<UserDetails />} />
              <Route path="/status" element={<Status />} />
              <Route path="/media" element={<AllMediaPage />} />
              <Route path="/calls" element={<Call />} />
              <Route path="/setting" element={<Setting />} />

              <Route path="/help">
                <Route index element={<HelpPage />} />
                <Route path="get-started" element={<GetStarted />} />
                <Route path="security" element={<Security />} />
                <Route path="chat-media" element={<ChatMedia />} />
                <Route path="privacy" element={<Privacy />} />
                <Route path="contact-support" element={<ContactSupport />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </div>
      {isServerUnavailable && <ServerOfflinePage />}
    </>
  );
};

export default App;
