import { Router } from 'express';
import {
  getAllInvoices,
  getInvoiceById,
  createInvoice,
  downloadInvoicePDF,
  deleteInvoice,
} from '../controllers/invoiceController';

const router = Router();

router.get('/', getAllInvoices);
router.get('/:id/pdf', downloadInvoicePDF);
router.get('/:id', getInvoiceById);
router.post('/', createInvoice);
router.delete('/:id', deleteInvoice);

export default router;
