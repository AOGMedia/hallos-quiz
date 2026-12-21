import { useParams } from "react-router-dom";
import InvitePage from "@/features/invite/InvitePage";

/** /invite/:token */
const InviteLanding = () => {
  const { token = "" } = useParams<{ token: string }>();
  return <InvitePage key={token} token={token} />;
};

export default InviteLanding;
