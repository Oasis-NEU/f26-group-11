"use client";
import { useParams } from "next/navigation";
import { CommunityPage } from "@/components/discussions";

export default function Page() {
  const { slug } = useParams<{ slug: string }>();
  return <CommunityPage key={slug} slug={slug} />;
}
