import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, ShoppingCart, Scale, Check, Leaf } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCompare } from '../context/CompareContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/currency';
import SafeImage from './SafeImage';

const ProductCard = ({ product, onNotify }) => {
  const { addToCart } = useCart();
  const { isInCompare, toggleCompare } = useCompare();
  const { showToast } = useToast();
  const [adding, setAdding] = useState(false);

  const compared = isInCompare(product._id);

  const hasOriginalPrice =
    typeof product.originalPrice === 'number' && product.originalPrice > product.price;
  const hasRealRating =
    typeof product.rating === 'number' &&
    product.rating > 0 &&
    typeof product.numReviews === 'number' &&
    product.numReviews > 0;

  const notify = (type, text) => {
    if (onNotify) {
      onNotify(type, text);
    } else {
      showToast(type, text);
    }
  };

  const handleAdd = async () => {
    setAdding(true);
    try {
      await addToCart(product, 1);
      notify('success', `${product.name} added to cart.`);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Could not add item.';
      notify('error', msg);
    } finally {
      setAdding(false);
    }
  };

  const handleCompare = () => {
    const result = toggleCompare(product._id);
    if (result.limitReached) {
      notify('error', 'You can compare up to 4 products at once.');
    } else if (result.added) {
      notify('success', `${product.name} added to comparison.`);
    } else {
      notify('success', `${product.name} removed from comparison.`);
    }
  };

  return (
    <article className="product-card">
      <div className="product-img-frame">
        <div className="product-img-wrap">
          <Link to={`/products/${product._id}`} style={{ display: 'block', height: '100%' }}>
            <SafeImage src={product.image} alt={product.name} />
          </Link>

          {typeof product.ecoScore === 'number' && (
            <div className="product-score-badge tabular-nums" title="EcoBasket 100-Point Eco Score">
              <Leaf size={12} aria-hidden="true" />
              <span>Eco: {product.ecoScore}/100</span>
            </div>
          )}

          <button
            type="button"
            className={`product-compare-circle ${compared ? 'active' : ''}`}
            onClick={handleCompare}
            title={compared ? 'Remove from comparison' : 'Add to Green Comparison'}
            aria-label={compared ? 'Remove from comparison' : 'Add to Green Comparison'}
          >
            {compared ? <Check size={15} /> : <Scale size={15} />}
          </button>
        </div>
      </div>

      <div className="product-body">
        <div className="product-meta-row">
          <span className="product-category">{product.category}</span>
          {product.ecoBadge && <span className="product-eco-chip">{product.ecoBadge}</span>}
        </div>

        <Link to={`/products/${product._id}`}>
          <h3 className="product-title">{product.name}</h3>
        </Link>

        {product.material && (
          <p className="product-sustainability-note" title={product.material}>
            {product.material}
          </p>
        )}

        {hasRealRating && (
          <div className="product-rating tabular-nums">
            <Star size={14} fill="var(--color-star)" color="var(--color-star)" aria-hidden="true" />
            <strong style={{ color: 'var(--color-charcoal)' }}>
              {Number(product.rating).toFixed(1)}
            </strong>
            <span>({product.numReviews})</span>
          </div>
        )}

        <div className="product-footer">
          <div className="product-price-wrap">
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem' }}>
              <span className="product-price">{formatINR(product.price)}</span>
              {hasOriginalPrice && (
                <span className="product-original-price tabular-nums">
                  {formatINR(product.originalPrice)}
                </span>
              )}
            </div>
            <span
              className="product-stock-label"
              style={{
                color: product.stock > 0 ? 'var(--color-sage-text)' : 'var(--color-danger)',
              }}
            >
              <span
                className="stock-dot"
                style={{
                  backgroundColor: product.stock > 0 ? 'var(--color-forest)' : 'var(--color-danger)',
                }}
              />
              {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm btn-pill"
            disabled={adding || product.stock <= 0}
            onClick={handleAdd}
          >
            <ShoppingCart size={14} aria-hidden="true" />
            {adding ? 'Adding...' : product.stock <= 0 ? 'Sold Out' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
