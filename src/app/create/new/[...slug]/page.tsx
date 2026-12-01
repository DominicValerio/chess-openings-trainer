//app/create/new/[...slug]/page.tsx
import { CreateClient } from "./create-client"; // Adjust this import path to match where your LearnClient actually lives

export default async function NewRepertoirePage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;

  // slug[0] -> SIDE (e.g., "WHITE" or "BLACK")
  // slug[1] -> NAME (e.g., "King's Indian Defense")
  const side = slug[0] ? decodeURIComponent(slug[0]) : "WHITE";
  const name = slug[1] ? decodeURIComponent(slug[1]) : "Untitled Repertoire";

  const repertoirePlaceholder = {
    id: "new",
    name: name,
    side: side,
  };

  return (
    <CreateClient 
      repertoire={repertoirePlaceholder} 
      initialLines={[]} 
      isDraft={true} 
    />
  );
}