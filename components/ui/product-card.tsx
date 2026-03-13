import { Heart, ShoppingBag } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export interface Product {
  name: string
  category: string
  description: string
  price: number
  imageUrl: string
}

export interface ProductCardProps {
  product: Product
  className?: string
  onAddToWishlist?: (product: Product) => void
  onAddToCart?: (product: Product) => void
}

export function ProductCard({
  product,
  className,
  onAddToWishlist,
  onAddToCart,
}: ProductCardProps) {
  return (
    <Card className={cn("w-full max-w-xs text-left", className)}>
      <img
        src={product.imageUrl}
        alt={product.name}
        className="aspect-[4/5] w-full object-cover"
      />
      <CardContent className="flex flex-col gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
            {product.category}
          </p>
          <p className="text-sm font-medium">{product.name}</p>
          <p className="text-xs text-muted-foreground">{product.description}</p>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">
            ${product.price.toFixed(2)}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => onAddToWishlist?.(product)}
            >
              <Heart className="size-3.5" />
            </Button>
            <Button
              size="icon-sm"
              onClick={() => onAddToCart?.(product)}
            >
              <ShoppingBag className="size-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
