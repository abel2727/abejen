import { currentUser } from "@clerk/nextjs/server";
import { Metadata } from "next";
import AskAiChat from "./components/ask-ai-chat";

export const metadata: Metadata = { title: "Ask AI" };

export default async function AskAiPage() {
  const user = await currentUser();
  return <AskAiChat firstName={user?.firstName} />;
}
