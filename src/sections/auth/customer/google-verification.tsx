import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useAuthContext } from "../../../auth/hooks/useAuthContext";
import { paths } from "../../../routes/paths";
import { getAndClearGoogleOAuthOrigin } from "../../../auth/utils/google-oauth.utils";

export default function GoogleVerification() {
    const { googleLoginVerification } = useAuthContext();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");
    const success = searchParams.get("success");

    useEffect(() => {
        const verify = async () => {
            const origin = getAndClearGoogleOAuthOrigin();
            if (success === "true" && token) {
                try {
                    await googleLoginVerification(token);
                    navigate(paths.dashboard.root, { replace: true });
                } catch {
                    navigate(`${origin}?googleError=Google login failed. Please try again.`, { replace: true });
                }
            } else {
                navigate(`${origin}?googleError=Google sign-in was unsuccessful. Please try again.`, { replace: true });
            }
        };
        verify();
    }, [token, success, googleLoginVerification, navigate]);

    return null;
}
