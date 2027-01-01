import Academy from "../../components/Academy";
export default async function Page({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  return <Academy initialPath={path.join("/")} />;
}
