import { useAuth } from '../context/AuthContext.jsx'
import BuyerHeader from './BuyerHeader'
import SellerHeader from './SellerHeader'

export default function ModeHeader({ active }) {
  const { user } = useAuth()
  // Admin gets admin header (still using original Header for admin?)
  // For simplicity, admin retains existing Header (imported elsewhere).
  if (!user) return null
  if (user.role === 'freelancer') {
    return <SellerHeader active={active} />
  }
  // client or other non-admin
  return <BuyerHeader active={active} />
}
