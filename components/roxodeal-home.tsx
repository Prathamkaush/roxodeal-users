"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import { ProductGrid } from "./marketplace";
import { LoadingImage } from "./loading-image";
import { RoxodealLoader } from "./roxodeal-loader";
import { PlatformReviewHighlights } from "./platform-review-highlights";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Boxes,
  Check,
  ChevronRight,
  CircuitBoard,
  Cog,
  Factory,
  FlaskConical,
  Headphones,
  MapPin,
  MessageSquareText,
  PackageCheck,
  PackageOpen,
  ShieldCheck,
  Shirt,
  Truck,
  Wrench,
} from "lucide-react";
import { MarketplaceHeader, MarketplaceFooter } from "./roxodeal-shell";
import { appHref } from "@/lib/app-links";
import { useMarketplace } from "@/lib/store";
import { categories, type Product, type Seller } from "@/lib/data";
import { money, businessExperience } from "@/lib/utils";

const industries = [
  {
    name: "Industrial Machinery",
    Icon: Cog,
    SubIcon: Factory,
    caption: "Equipment & production",
  },
  {
    name: "Packaging Materials",
    Icon: PackageOpen,
    SubIcon: Boxes,
    caption: "Pack. Protect. Deliver.",
  },
  {
    name: "Raw Textiles",
    Icon: Shirt,
    SubIcon: Truck,
    caption: "Fabrics & finished goods",
  },
  {
    name: "Electronics & Components",
    Icon: CircuitBoard,
    SubIcon: Cog,
    caption: "Parts that power business",
  },
  {
    name: "Construction Materials",
    Icon: Wrench,
    SubIcon: Boxes,
    caption: "Build with better materials",
  },
  {
    name: "Chemical & Distribution",
    Icon: FlaskConical,
    SubIcon: PackageOpen,
    caption: "Industrial supplies",
  },
];

function SupplierCard({ seller }: { seller: Seller }) {
  const { state } = useMarketplace();
  const products = state.products.filter(
    (product) => product.sellerId === seller.id && product.status === "Active",
  );
  return (
    <Link
      className="rx-supplier-card rx-supplier-split-card"
      href={"/suppliers/" + seller.id}
    >
      <div className="rx-supplier-details">
        <div className="rx-supplier-logo">
          {seller.profileImage ? (
            <img
              className="rx-profile-photo"
              src={seller.profileImage}
              alt={seller.company}
            />
          ) : (
            seller.company
              .split(" ")
              .map((word) => word[0])
              .slice(0, 2)
              .join("")
          )}
          {seller.kyc === "Approved" && <BadgeCheck size={17} />}
        </div>
        <h3>{seller.company}</h3>
        {seller.kyc === "Approved" && (
          <span className="rx-verified">
            <ShieldCheck size={13} /> Verified supplier
          </span>
        )}
        <p>
          <MapPin size={13} /> {seller.city}, India
        </p>
        <small>{businessExperience(seller.years)}</small>
        <span className="rx-card-action">
          View supplier <ArrowRight size={14} />
        </span>
      </div>
      <div className="rx-supplier-catalogue">
        <span className="rx-supplier-catalogue-label">
          From their catalogue
        </span>
        <div className="rx-supplier-product-tiles">
          {products.slice(0, 4).map((product) => (
            <span className="rx-supplier-product-tile" key={product.id}>
              <span className="rx-supplier-tile-image">
                <LoadingImage src={product.image} alt={product.name} />
              </span>
              <span className="rx-supplier-tile-name">{product.name}</span>
            </span>
          ))}
          {!products.length && (
            <span className="rx-supplier-no-products">
              <Factory size={32} />
              <span>{seller.category || "Business supplier"}</span>
              <small>Explore supplier profile</small>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function QuickRfq() {
  const router = useRouter();
  return (
    <section className="rx-rfq" aria-labelledby="rfq-heading">
      <div className="rx-rfq-icon">
        <MessageSquareText size={22} />
      </div>
      <span className="rx-eyebrow">LET SUPPLIERS COME TO YOU</span>
      <h2 id="rfq-heading">Quick RFQ</h2>
      <p>
        Tell us what you need.
        <br />
        Connect with relevant manufacturers.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const values = new FormData(event.currentTarget);
          const query = new URLSearchParams();
          for (const key of ["product", "category", "quantity", "city"])
            query.set(key, String(values.get(key) || ""));
          router.push("/buyer/requirements/create?" + query);
        }}
      >
        <label>
          Product name
          <input
            name="product"
            placeholder="e.g. Cotton T-shirts"
            required
            minLength={5}
          />
        </label>
        <label>
          Industry
          <select name="category" aria-label="Industry" required>
            <option value="">Select a category</option>
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <div className="rx-rfq-row">
          <label>
            Quantity
            <input
              name="quantity"
              type="number"
              min={1}
              required
              placeholder="e.g. 500"
            />
          </label>
          <label>
            Delivery city
            <input
              name="city"
              placeholder="e.g. Delhi"
              required
              minLength={2}
            />
          </label>
        </div>
        <button className="rx-button rx-gold" type="submit">
          Get supplier quotes <ArrowRight size={16} />
        </button>
      </form>
      <small>
        <Check size={13} /> Free to post · Add specifications next
      </small>
    </section>
  );
}

function moveSlider(element: HTMLDivElement | null, direction: number) {
  if (!element) return;
  const card = element.querySelector<HTMLElement>(
    ".rx-supplier-card, .ms-product-card",
  );
  const row = element.querySelector(".ms-product-grid") || element;
  const gap = parseFloat(window.getComputedStyle(row).columnGap) || 16;
  const step = (card?.getBoundingClientRect().width || 240) + gap;
  const end = Math.max(0, element.scrollWidth - element.clientWidth);
  const left =
    direction > 0 && element.scrollLeft >= end - 4
      ? 0
      : direction < 0 && element.scrollLeft <= 4
        ? end
        : Math.max(0, Math.min(element.scrollLeft + direction * step, end));
  element.scrollTo({ left, behavior: "smooth" });
}

function useAutoSlider(count: number) {
  const track = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (
      hovered ||
      focused ||
      count < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = window.setInterval(() => {
      if (!document.hidden) moveSlider(track.current, 1);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [hovered, focused, count]);
  return {
    track,
    move: (direction: number) => moveSlider(track.current, direction),
    interactions: {
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocusCapture: () => setFocused(true),
      onBlurCapture: (event: FocusEvent<HTMLDivElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setFocused(false);
      },
    },
  };
}

function SliderArrows({
  label,
  onMove,
  disabled = false,
}: {
  label: string;
  onMove: (direction: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="rx-slider-actions">
      <button
        type="button"
        onClick={() => onMove(-1)}
        disabled={disabled}
        aria-label={"Previous " + label}
      >
        <ArrowLeft size={19} />
      </button>
      <button
        type="button"
        onClick={() => onMove(1)}
        disabled={disabled}
        aria-label={"Next " + label}
      >
        <ArrowRight size={19} />
      </button>
    </div>
  );
}

function SupplierSlider({ suppliers }: { suppliers: Seller[] }) {
  const { track, move, interactions } = useAutoSlider(suppliers.length);
  return (
    <section className="rx-featured-slider" aria-label="Featured suppliers">
      <div className="rx-section-heading">
        <div>
          <span className="rx-eyebrow">MEET YOUR NEXT BUSINESS PARTNER</span>
          <h1>Source directly from suppliers</h1>
        </div>
        <Link className="rx-view-all-sellers" href="/suppliers">
          View all sellers <ArrowRight size={15} />
        </Link>
      </div>
      <div
        className="rx-supplier-slider"
        id="home-suppliers-slider"
        ref={track}
        {...interactions}
        tabIndex={0}
        aria-label="Supplier cards. Scroll to explore."
      >
        {suppliers.map((seller) => (
          <SupplierCard key={seller.id} seller={seller} />
        ))}
        {!suppliers.length && (
          <p>
            Supplier profiles will appear here as they join the marketplace.
          </p>
        )}
      </div>
      <SliderArrows
        label="suppliers"
        onMove={move}
        disabled={suppliers.length < 2}
      />
    </section>
  );
}

function BestDeals({ products }: { products: Product[] }) {
  const deals = products.filter(
    (product) => Number.isFinite(product.price) && product.price < 1500,
  );
  const { track, move, interactions } = useAutoSlider(deals.length);
  return (
    <section
      className="rx-best-deals rx-compact-products"
      aria-labelledby="best-deals-heading"
    >
      <div className="rx-section-heading">
        <div>
          <span className="rx-eyebrow">GREAT FINDS. SMALLER PRICES.</span>
          <h2 id="best-deals-heading">Best deals</h2>
          <p>Products below {money(1500)} per unit</p>
        </div>
        <Link href="/products">
          View all products <ArrowRight size={14} />
        </Link>
      </div>
      {deals.length ? (
        <>
          <div
            className="rx-deals-slider"
            id="home-deals-slider"
            ref={track}
            {...interactions}
            tabIndex={0}
            aria-label="Best deals. Products priced below 1500 rupees."
          >
            <ProductGrid products={deals} />
          </div>
          <SliderArrows
            label="deals"
            onMove={move}
            disabled={deals.length < 2}
          />
        </>
      ) : (
        <div className="rx-deals-empty">
          New deals below {money(1500)} will appear here as suppliers list them.{" "}
          <Link href="/products">
            Browse all products <ArrowRight size={14} />
          </Link>
        </div>
      )}
    </section>
  );
}

export function Home() {
  const { state, ready } = useMarketplace();
  const suppliers = state.sellers
    .filter((seller) => seller.active !== false)
    .sort(
      (a, b) => Number(b.kyc === "Approved") - Number(a.kyc === "Approved"),
    );
  const products = state.products.filter(
    (product) => product.status === "Active",
  );
  if (!ready)
    return <RoxodealLoader label="Finding products and suppliers..." />;
  return (
    <div className="rx-site">
      <MarketplaceHeader />
      <main className="rx-home rx-product-first-home">
        <div className="rx-primary-column">
          <SupplierSlider suppliers={suppliers} />
          <BestDeals products={products} />
          <section
            className="rx-home-products rx-compact-products"
            aria-labelledby="home-products-heading"
          >
            <div className="rx-section-heading">
              <div>
                <span className="rx-eyebrow">STRAIGHT FROM MANUFACTURERS</span>
                <h2 id="home-products-heading">Discover wholesale products</h2>
              </div>
              <Link href="/products">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <ProductGrid products={products.slice(0, 20)} />
          </section>
          <section className="rx-buyer-banner">
            <PackageCheck size={36} />
            <div>
              <h2>One requirement. The right connections.</h2>
              <p>
                Connect with relevant suppliers and discuss your buying needs
                directly.
              </p>
            </div>
            <Link
              href="/buyer/requirements/create"
              className="rx-button rx-gold"
            >
              Post a requirement <ArrowRight size={16} />
            </Link>
          </section>
          <div className="rx-trust-strip">
            {[
              { Icon: ShieldCheck, label: "Supplier KYC checks" },
              { Icon: MessageSquareText, label: "Direct connections" },
              { Icon: Boxes, label: "Industry categories" },
              { Icon: Headphones, label: "Business support" },
            ].map(({ Icon, label }) => (
              <div key={label}>
                <Icon size={21} />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
        <aside
          className="rx-market-sidebar rx-sourcing-sidebar"
          aria-label="Sourcing tools"
        >
          <section className="rx-sidebar-intro">
            <span className="rx-eyebrow">DIRECT FROM THE SOURCE</span>
            <h2>Your factory-to-buyer marketplace</h2>
            <p>
              Discover manufacturers and source wholesale products for your
              business.
            </p>
            <Link
              href={appHref("seller", "/seller/dashboard")}
              className="rx-button rx-gold"
            >
              Join as a supplier <ArrowRight size={14} />
            </Link>
          </section>
          <section id="industries" className="rx-sidebar-section">
            <div className="rx-section-heading">
              <h2>Top industry categories</h2>
              <Link href="/categories">View all</Link>
            </div>
            <div className="rx-sidebar-categories">
              {industries.map(({ name, Icon }) => (
                <Link
                  href={"/products?category=" + encodeURIComponent(name)}
                  key={name}
                >
                  <Icon size={23} />
                  <span>{name}</span>
                  <ChevronRight size={14} />
                </Link>
              ))}
            </div>
          </section>
          <QuickRfq />
          <section className="rx-how">
            <span className="rx-eyebrow">FROM SEARCH TO SUPPLIER</span>
            <h2>How it works</h2>
            <p>
              Explore products, connect with suppliers, and agree your terms and
              delivery directly.
            </p>
          </section>
        </aside>
      </main>
      <div className="ms-public-main rx-home-review-container">
        <PlatformReviewHighlights />
      </div>
      <MarketplaceFooter />
    </div>
  );
}
