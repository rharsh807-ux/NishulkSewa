import { createContext, useContext, useState, useCallback, useEffect } from "react";
import ConfirmDialog from "../components/ConfirmDialog";
import { CheckIcon, AlertCircleIcon, HeartIcon, XIcon } from "../components/Icons";

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const [notification, setNotification] = useState({
    isOpen: false,
    type: "success", // "success" | "error" | "info" | "urgent"
    title: "",
    message: "",
    confirmText: "OK",
    onConfirm: null,
  });

  const hideNotification = useCallback(() => {
    setNotification((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const showNotification = useCallback(
    ({
      type = "success",
      title = "",
      message = "",
      confirmText = "OK",
      onConfirm = null,
    }) => {
      // Default titles based on type if not provided
      let defaultTitle = title;
      if (!defaultTitle) {
        if (type === "success") defaultTitle = "Action Completed";
        else if (type === "error") defaultTitle = "Notice";
        else if (type === "urgent") defaultTitle = "🚨 Community Alert";
        else defaultTitle = "Notification";
      }

      setNotification({
        isOpen: true,
        type,
        title: defaultTitle,
        message,
        confirmText,
        onConfirm,
      });
    },
    []
  );

  const notifySuccess = useCallback(
    (message, title = "Success") => {
      showNotification({ type: "success", title, message });
    },
    [showNotification]
  );

  const notifyError = useCallback(
    (message, title = "Notice") => {
      showNotification({ type: "error", title, message });
    },
    [showNotification]
  );

  const notifyAlert = useCallback(
    (message, title = "Attention") => {
      showNotification({ type: "info", title, message });
    },
    [showNotification]
  );

  const notifyUrgent = useCallback(
    (message, title = "🚨 Urgent Rescue Alert") => {
      showNotification({ type: "urgent", title, message, confirmText: "Acknowledge" });
    },
    [showNotification]
  );

  // ASK A YES/NO QUESTION:  if (!(await ask({ title, message }))) return;
  const [question, setQuestion] = useState(null);

  const ask = useCallback(
    (options) =>
      new Promise((resolve) => {
        setQuestion({
          options,
          answer: (value) => {
            setQuestion(null);
            resolve(value);
          },
        });
      }),
    []
  );

  // INTERCEPT NATIVE WINDOW.ALERT SO NO NATIVE PROMPTS EVER POP UP
  useEffect(() => {
    const originalAlert = window.alert;
    window.alert = (msg) => {
      const text = typeof msg === "object" ? JSON.stringify(msg) : String(msg || "");
      if (text.includes("🚨") || text.toLowerCase().includes("urgent")) {
        notifyUrgent(text);
      } else if (text.toLowerCase().includes("success") || text.toLowerCase().includes("completed")) {
        notifySuccess(text);
      } else if (text.toLowerCase().includes("failed") || text.toLowerCase().includes("error")) {
        notifyError(text);
      } else {
        notifyAlert(text);
      }
    };

    return () => {
      window.alert = originalAlert;
    };
  }, [notifySuccess, notifyError, notifyAlert, notifyUrgent]);

  const handleConfirm = () => {
    if (notification.onConfirm) {
      notification.onConfirm();
    }
    hideNotification();
  };

  // ICON AND BADGE STYLES
  const getIconConfig = () => {
    switch (notification.type) {
      case "success":
        return {
          wrapper: "bg-[#E9F3F4] text-[#077882] border border-[#D6E9EB]",
          button: "bg-[#077882] hover:bg-[#045F68] text-white shadow-soft",
          icon: <CheckIcon className="w-8 h-8" />,
        };
      case "error":
        return {
          wrapper: "bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]",
          button: "bg-[#DC2626] hover:bg-[#B91C1C] text-white shadow-soft",
          icon: <AlertCircleIcon className="w-8 h-8" />,
        };
      case "urgent":
        return {
          wrapper: "bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A] animate-pulse",
          button: "bg-[#D97706] hover:bg-[#B45309] text-white shadow-warm",
          icon: <AlertCircleIcon className="w-8 h-8" />,
        };
      default:
        return {
          wrapper: "bg-[#F5E8DF] text-[#9C5B0D] border border-[#CFE5E4]",
          button: "bg-[#077882] hover:bg-[#045F68] text-white shadow-soft",
          icon: <HeartIcon className="w-8 h-8" />,
        };
    }
  };

  const iconConfig = getIconConfig();

  return (
    <NotificationContext.Provider
      value={{
        showNotification,
        hideNotification,
        notifySuccess,
        notifyError,
        notifyAlert,
        notifyUrgent,
        ask,
      }}
    >
      {children}

      {question && <ConfirmDialog question={question.options} answer={question.answer} />}

      {/* CENTERED UI BASED MODAL NOTIFICATION */}
      {notification.isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fadeIn">
          <div
            className="relative w-full max-w-md bg-white rounded-3xl border border-[#D5E9E8] shadow-2xl p-7 text-center transform transition-all scale-100 animate-scaleUp"
            role="dialog"
            aria-modal="true"
          >
            {/* CLOSE BUTTON TOP-RIGHT */}
            <button
              onClick={hideNotification}
              className="absolute top-4 right-4 p-1.5 rounded-full text-[#90A8A7] hover:text-[#1A3437] hover:bg-[#F0F7F7] transition"
              aria-label="Close notification"
            >
              <XIcon className="w-5 h-5" />
            </button>

            {/* CENTERED ICON */}
            <div
              className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4 ${iconConfig.wrapper}`}
            >
              {iconConfig.icon}
            </div>

            {/* TITLE */}
            <h3 className="font-serif text-2xl font-bold text-[#08393D] tracking-tight">
              {notification.title}
            </h3>

            {/* MESSAGE BODY */}
            <p className="text-sm text-[#5B706F] mt-2.5 leading-relaxed whitespace-pre-line px-2 font-medium">
              {notification.message}
            </p>

            {/* ACTION BUTTON */}
            <div className="mt-6 pt-2">
              <button
                onClick={handleConfirm}
                autoFocus
                className={`w-full py-3.5 px-6 rounded-2xl font-bold text-sm transition-all duration-200 ${iconConfig.button}`}
              >
                {notification.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotification must be used within a NotificationProvider");
  }
  return context;
};

export default NotificationContext;
