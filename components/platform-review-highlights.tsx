"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAutoSlider, SliderArrows } from "./auto-slider";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function PlatformReviewHighlights() {
  const query = useQuery<{
    items: Array<{
      id: string;
      message: string;
      rating: number;
      user: { name: string };
    }>;
    total: number;
  }>({
    queryKey: ["platform-review-highlights"],
    queryFn: () => api("/reviews?page=1"),
  });
  const reviews = query.data?.items || [];
  const { track, move, interactions } = useAutoSlider(reviews.length);
  return (
    <section
      className="rx-platform-reviews"
      aria-labelledby="platform-reviews-heading"
    >
      <div className="rx-catalogue-heading">
        <div>
          <span className="rx-section-label">FROM OUR BUYERS</span>
          <h2 id="platform-reviews-heading">Marketplace experiences</h2>
        </div>
        <Link href="/reviews">
          Read all reviews <ArrowRight size={15} />
        </Link>
      </div>
      {query.isPending ? (
        <div
          className="rx-review-skeleton rx-image-shimmer"
          role="status"
          aria-label="Loading buyer reviews"
        />
      ) : query.error ? (
        <p>Buyer reviews are temporarily unavailable.</p>
      ) : reviews.length ? (
        <>
          <div
            className="rx-platform-review-slider"
            ref={track}
            {...interactions}
            tabIndex={0}
            aria-label="Buyer feedback. Scroll to explore reviews."
          >
            {reviews.map((review) => (
              <article className="ms-card rx-review-card" key={review.id}>
                <span
                  className="rx-review-stars"
                  aria-label={`${review.rating} out of 5 stars`}
                >
                  {"★".repeat(review.rating)}
                </span>
                <p>{review.message}</p>
                <strong>{review.user.name}</strong>
              </article>
            ))}
          </div>
          <SliderArrows
            label="reviews"
            onMove={move}
            disabled={reviews.length < 2}
          />
        </>
      ) : (
        <p>
          No platform reviews yet.{" "}
          <Link href="/buyer/feedback">Share your experience</Link>
        </p>
      )}
    </section>
  );
}
