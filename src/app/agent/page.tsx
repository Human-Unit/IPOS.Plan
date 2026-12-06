import { isAdmin } from "@/lib/admin/auth";
import { ManagerAgentScreen } from "@/features/manager-agent/manager-agent-screen";

export const metadata = { title: "Агент медиасектора · IPOS.Plan" };

export default async function Page() {
  const aiAvailable = Boolean(process.env.IPOS_AGENT_OPENAI_KEY && process.env.IPOS_AGENT_OPENAI_MODEL) && await isAdmin();
  return <ManagerAgentScreen aiAvailable={aiAvailable} />;
}
