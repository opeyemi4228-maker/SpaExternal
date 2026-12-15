import BranchPage, { branchMetadata } from "@/components/branches/BranchPage";

export const revalidate = 300;
export const metadata = branchMetadata("skincare-kitchen");

export default function Page() {
  return <BranchPage slug="skincare-kitchen" />;
}
