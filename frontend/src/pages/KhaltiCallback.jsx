import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Clock, XCircle } from 'lucide-react';
import { PageLoader, Spinner } from '../components/ui';
import { useCart } from '../context/CartContext';
import { getErrorMessage } from '../services/api';
import { paymentService } from '../services';

export default function KhaltiCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refresh } = useCart();
  const [state, setState] = useState({ status: 'verifying' });
  const [retrying, setRetrying] = useState(false);
  const ran = useRef(false);
  const pidx = params.get('pidx');

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!pidx) {
      setState({ status: 'error', message: 'Missing payment reference.' });
      return;
    }
    paymentService
      .verifyKhalti(pidx)
      .then(async (res) => {
        if (res.status === 'Completed') {
          await refresh();
          toast.success('Payment successful!');
          navigate(`/order-success/${res.order._id}`, { replace: true });
        } else {
          setState({ status: res.status, message: res.message, order: res.order });
        }
      })
      .catch((err) => setState({ status: 'error', message: getErrorMessage(err) }));
  }, [pidx, navigate, refresh]);

  const retry = async () => {
    setRetrying(true);
    try {
      const res = await paymentService.initiateKhalti(state.order._id);
      window.location.assign(res.paymentUrl);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setRetrying(false);
    }
  };

  if (state.status === 'verifying') return <PageLoader label="Verifying your Khalti payment..." />;

  const pending = ['Pending', 'Initiated'].includes(state.status);
  return (
    <div className="container-x max-w-lg py-16 text-center">
      <div className={`mx-auto grid h-20 w-20 place-items-center rounded-full ${pending ? 'bg-amber-100 text-amber-600' : 'bg-red-100 text-red-600'}`}>
        {pending ? <Clock size={40} /> : <XCircle size={40} />}
      </div>
      <h1 className="mt-6 text-2xl font-bold text-ink-900">{pending ? 'Payment pending' : 'Payment not completed'}</h1>
      <p className="mt-2 text-slate-500">
        {pending
          ? 'Your payment has not been completed yet. You can retry the payment below.'
          : `${state.message || 'The payment was not successful.'} No money has been charged for this order.`}
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        {pending && state.order && (
          <button onClick={retry} disabled={retrying} className="btn-primary">
            {retrying && <Spinner size={16} />} Retry payment
          </button>
        )}
        <Link to="/cart" className="btn-outline">Back to cart</Link>
        <Link to="/account/orders" className="btn-ghost">My orders</Link>
      </div>
    </div>
  );
}
