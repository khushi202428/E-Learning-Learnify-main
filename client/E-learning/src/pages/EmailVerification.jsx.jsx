import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  useSendOtpMutation,
  useVerifyEmailMutation,
} from "@/features/api/authApi";

const EmailVerification = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const storeEmail = useSelector((state) => state.auth.user?.email);
  const email = storeEmail || searchParams.get("email");
  const shouldAutoSend = searchParams.get("autoSend") === "1";
  console.log("Email for verification:", email);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [timer, setTimer] = useState(0);
  const inputRefs = useRef([]);
  const hasAutoSentRef = useRef(false);

  const [sendOtp, { isLoading: otpLoading }] = useSendOtpMutation();
  const [verifyEmail, { isLoading: verifyLoading }] = useVerifyEmailMutation();

  // Restore countdown from localStorage
  useEffect(() => {
    const sentAt = localStorage.getItem("lastOtpSentAt");
    const savedDevOtp = localStorage.getItem("lastDevOtp");
    if (savedDevOtp && savedDevOtp.length === 6) {
      setOtp(savedDevOtp.split(""));
    }
    if (sentAt) {
      const elapsed = Math.floor((Date.now() - Number(sentAt)) / 1000);
      const remaining = 60 - elapsed;
      if (remaining > 0) {
        setTimer(remaining);
      } else {
        localStorage.removeItem("lastOtpSentAt");
      }
    }
  }, []);

  // Countdown timer logic
  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev === 1) localStorage.removeItem("lastOtpSentAt");
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  useEffect(() => {
    if (!shouldAutoSend || !email || timer > 0 || hasAutoSentRef.current) return;
    hasAutoSentRef.current = true;
    handleSendOtp();
  }, [shouldAutoSend, email, timer]);

  const handleSendOtp = async () => {
    if (!email) return toast.error("Email not found. Try logging in again.");
    try {
      const response = await sendOtp({ email, purpose: "email_verification" }).unwrap();
      toast.success(response?.message || "OTP sent successfully!");

      if (response?.devOtp) {
        localStorage.setItem("lastDevOtp", String(response.devOtp));
        setOtp(String(response.devOtp).split("").slice(0, 6));
        toast.info(`Dev OTP: ${response.devOtp}`);
      }

      localStorage.setItem("lastOtpSentAt", Date.now().toString());
      setTimer(60);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to send OTP.");
    }
  };

  const handleVerifyOtp = async () => {
    const joinedOtp = otp.join("");
    if (joinedOtp.length !== 6) return toast.error("Enter the full 6-digit OTP.");
    try {
      await verifyEmail({ email, otpCode: joinedOtp }).unwrap();
      toast.success("Email verified successfully!");
      localStorage.removeItem("lastOtpSentAt");
      localStorage.removeItem("lastDevOtp");
      setOtp(["", "", "", "", "", ""]);
      navigate("/login?tab=login");
    } catch (err) {
      if (err?.data?.devHint) {
        const hintedOtp = String(err.data.devHint).slice(0, 6);
        setOtp(hintedOtp.split(""));
        localStorage.setItem("lastDevOtp", hintedOtp);
        toast.info(`Try this OTP: ${hintedOtp}`);
      }
      toast.error(err?.data?.message || "Verification failed.");
    }
  };

  const handleOtpChange = (index, value) => {
    if (!/^[0-9]?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="w-full max-w-md mx-auto mt-20 p-6 border rounded-xl shadow-md space-y-6">
      <div className="text-sm text-muted-foreground">
        Verifying for email: <span className="font-medium">{email}</span>
      </div>

      <div className="space-y-2">
        <Label>Enter OTP</Label>
        <div className="flex justify-between gap-2">
          {otp.map((digit, idx) => (
            <Input
              key={idx}
              ref={(el) => (inputRefs.current[idx] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              className="text-center text-lg"
              value={digit}
              onChange={(e) => handleOtpChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <Button onClick={handleVerifyOtp} disabled={verifyLoading}>
          {verifyLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Verifying...
            </>
          ) : (
            "Verify OTP"
          )}
        </Button>
        <Button
          onClick={handleSendOtp}
          disabled={timer > 0 || otpLoading}
          variant="secondary"
        >
          {otpLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending...
            </>
          ) : timer > 0 ? `Resend in ${timer}s` : "Resend OTP"}
        </Button>
      </div>
    </div>
  );
};

export default EmailVerification;
