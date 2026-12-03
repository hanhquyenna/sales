import HubTabs from "@/components/app/icp/HubTabs";

// Knowledge Hub shell: Overview (the hub) and ICP tabs above each page.
export default function KnowledgeHubLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <HubTabs />
      {children}
    </div>
  );
}
