import { Suspense } from "react";
import { ChatWindow } from "@/features/agents";

export default function ChatPage() {
  return (
    <div className="-m-4 sm:-m-6 md:-m-8 flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* The open chat is read from ?c= in the URL */}
      <Suspense>
        <ChatWindow />
      </Suspense>
    </div>
  );
}
