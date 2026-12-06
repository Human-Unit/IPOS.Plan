import Link from "next/link";
import { WorkspaceHeader } from "@/components/plan/workspace-header";

export function EditorialHeader({ backHref, backLabel }: { backHref: string; backLabel: string }) {
  return (
    <>
      <WorkspaceHeader />
      <div className="ipos-editorial-breadcrumb">
        <Link className="ipos-breadcrumb" href={backHref}>{backLabel}</Link>
      </div>
    </>
  );
}
