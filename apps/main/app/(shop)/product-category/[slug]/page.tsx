import { CategoryView } from '@/app/views';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  return <CategoryView slug={slug} />;
}
