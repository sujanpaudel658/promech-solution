import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { BUSINESS } from '../utils/business';

const POLICIES = {
  privacy: {
    title: 'Privacy policy',
    updated: '19 December 2026',
    sections: [
      ['Who we are', `${BUSINESS.name} sells CCTV cameras, audio products and computer accessories from ${BUSINESS.address}. You can reach us at ${BUSINESS.email} or ${BUSINESS.phone}.`],
      ['Information we collect', 'We collect the name, email, phone number and delivery address you provide when you create an account, place an order, send an enquiry or subscribe to updates. Order and payment status are stored so we can fulfil and support the purchase. Khalti processes wallet payments; we store the payment reference and result, not your wallet PIN.'],
      ['How we use information', 'We use your details to process orders, arrange delivery, answer support requests, prevent misuse, and send order updates. We do not sell customer lists.'],
      ['Cookies and local storage', 'The store uses a secure sign-in cookie and keeps a guest cart in your browser until you sign in. These are needed for the shop to work.'],
      ['Sharing', 'We share delivery details with the courier or staff member fulfilling the order, and payment references with Khalti when you choose that method. We may disclose information if required by law.'],
      ['Retention and your choices', 'Order records are kept for accounting and warranty support. You can update profile details from your account, or ask us to correct or delete account information that we are not required to keep.'],
      ['Contact', `Privacy questions can be sent to ${BUSINESS.email} or ${BUSINESS.phone}.`],
    ],
  },
  terms: {
    title: 'Terms and conditions',
    updated: '19 December 2026',
    sections: [
      ['Using the store', `These terms apply when you browse or buy from ${BUSINESS.name}. By placing an order you confirm that the delivery details are accurate and that you accept these terms, the shipping policy and the return policy.`],
      ['Products and prices', 'Product prices are shown in Nepalese Rupees. We confirm price and stock on the server when the order is placed. If an item is unavailable, the order cannot be completed for that item.'],
      ['Orders', 'An order is accepted when it is placed for Cash on Delivery, or when a Khalti payment is verified. We may cancel an order if payment fails, stock cannot be reserved, or the delivery details cannot be used.'],
      ['Accounts', 'You are responsible for keeping your sign-in details private. We may suspend an account that is used for fraud or abuse.'],
      ['Liability', 'Products are supplied with the brand warranty described on the product or packaging. Our responsibility for a purchase is limited to repair, replacement, refund or the remedies required by applicable consumer law in Nepal.'],
      ['Contact', `${BUSINESS.name}, ${BUSINESS.address}. ${BUSINESS.phone}. ${BUSINESS.email}.`],
    ],
  },
  returns: {
    title: 'Return and refund policy',
    updated: '19 December 2026',
    sections: [
      ['7-day window', 'You may request a return within 7 days of delivery if the item is unused, in its original packaging, and includes accessories and the invoice or order ID.'],
      ['What can be returned', 'Eligible returns include items that arrived damaged, defective, or different from what you ordered. Change-of-mind returns are accepted only when the product is unused and resaleable.'],
      ['What cannot be returned', 'Items that have been installed, physically damaged after delivery, or returned without original packaging and accessories may be refused. Software licences and opened hygiene-sensitive items are not returnable unless faulty.'],
      ['How to request a return', 'Sign in, open the delivered order, and submit a return request. You can also call or email us with the order ID. We will confirm whether the item should be brought to the store or collected.'],
      ['Refunds', 'Approved Cash on Delivery refunds are paid by the method agreed with you. Approved Khalti payments are refunded to the same wallet after the returned item is checked. Refund timing depends on inspection and the payment provider.'],
      ['Cancellations', 'You can cancel an order yourself while it is Pending or Confirmed. After that, contact support. Paid cancelled orders are refunded after review.'],
    ],
  },
  shipping: {
    title: 'Shipping and delivery policy',
    updated: '19 December 2026',
    sections: [
      ['Coverage', 'We deliver across Nepal. Delivery availability for remote locations is confirmed when the order is reviewed.'],
      ['Charges', 'Delivery is free on orders of Rs. 5,000 or more after any coupon discount. Other orders have a delivery charge of Rs. 150.'],
      ['Timing', `Orders are usually prepared during business hours, ${BUSINESS.hours}. Delivery time depends on the destination and courier. We will update the order status as it moves from confirmation to shipment and delivery.`],
      ['Receiving an order', 'Please check the package on arrival. If it is damaged, note this with the delivery person and contact us the same day with the order ID.'],
      ['Failed delivery', 'If nobody is available, we or the courier will contact the phone number on the order. Repeated failed delivery may require the order to be collected from the store.'],
    ],
  },
  warranty: {
    title: 'Warranty policy',
    updated: '19 December 2026',
    sections: [
      ['Brand warranty', 'Products are genuine and carry the warranty offered by the brand or authorised distributor, unless the product page says otherwise. Warranty length and coverage follow the brand terms.'],
      ['What to keep', 'Keep the order invoice, packaging and serial number where the product has one. These are needed for a warranty claim.'],
      ['How to claim', `Contact ${BUSINESS.name} with the order ID, product name and a description of the fault. We will guide you through inspection, brand service, repair or replacement.`],
      ['What warranty does not cover', 'Warranty does not cover physical damage, liquid damage, unauthorised repair, power surge damage, or normal wear, unless the brand terms say otherwise.'],
      ['Installation', 'CCTV installation arranged with us is covered by the installation agreement confirmed at the time of service. Product warranty remains with the brand.'],
    ],
  },
};

export default function PolicyPage({ type }) {
  const policy = POLICIES[type];
  useDocumentTitle(policy.title);

  return (
    <div className="container-x max-w-3xl py-14">
      <p className="text-xs font-semibold tracking-[0.2em] text-accent-600 uppercase">Customer information</p>
      <h1 className="mt-3 text-4xl font-bold text-ink-900">{policy.title}</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated {policy.updated}</p>
      <div className="mt-8 space-y-6">
        {policy.sections.map(([heading, text]) => (
          <section key={heading} className="card p-6">
            <h2 className="text-lg font-semibold text-ink-900">{heading}</h2>
            <p className="mt-2 leading-relaxed text-slate-600">{text}</p>
          </section>
        ))}
      </div>
      <p className="mt-8 text-sm text-slate-500">
        Questions? <Link to="/contact" className="font-semibold text-accent-600">Contact the store</Link> or read the <Link to="/faq" className="font-semibold text-accent-600">FAQ</Link>.
      </p>
    </div>
  );
}
