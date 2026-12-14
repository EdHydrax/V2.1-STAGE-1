import React from "react";
import { Star } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function WishStar({ item }: { item: any }) {
  const { user, setUser } = useAuth();
  if (!user || item.slot !== "site") return null;

  const on = (user.wishlist || []).includes(item.id);
  const toggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const r = await api("/wishlist/toggle", { method: "POST", body: { item_id: item.id } });
      setUser(r.user);
      toast(
        r.on
          ? `${item.name} wishlisted — we'll shout if it's Theme of the Week`
          : `${item.name} removed from wishlist`
      );
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <button
      className={`eb-icon-btn eb-wish ${on ? "on" : ""}`}
      onClick={toggle}
      aria-pressed={on}
      title={on ? "Remove from wishlist" : "Add to wishlist"}
      data-testid={`wish-${item.id}`}
    >
      <Star size={13} fill={on ? "currentColor" : "none"} />
    </button>
  );
}
