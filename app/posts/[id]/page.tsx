"use client";
import { useParams } from "next/navigation";
import { PostDetailPage } from "@/components/post-detail";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <PostDetailPage key={id} id={id} />;
}
