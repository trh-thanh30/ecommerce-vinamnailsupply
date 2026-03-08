import ContinueShoppingButton from './ContinueShoppingButton';
import UpdateBasketButton from './UpdateBasketButton';

export default function CartActions() {
  return (
    <div className="mt-8 flex flex-col sm:flex-row justify-start items-center gap-3 border-t border-gray-100 pt-8">
      <ContinueShoppingButton className="w-full sm:w-auto" />

      <UpdateBasketButton disabled className="w-full sm:w-auto" />
    </div>
  );
}
