import { Controller, Get, Param, Post, Req } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Post('checkout/:invoiceId')
  createCheckoutSession(@Param('invoiceId') invoiceId: string) {
    return this.paymentsService.createCheckoutSession(invoiceId);
  }

  @Public()
  @Post('webhook')
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handleWebhook(@Req() req: any) {
    return this.paymentsService.handleWebhook(req);
  }

  @Get('invoice/:invoiceId')
  getPaymentsForInvoice(@Param('invoiceId') invoiceId: string) {
    return this.paymentsService.getPaymentsForInvoice(invoiceId);
  }

  @Get('receipt/:paymentId')
  getReceipt(@Param('paymentId') paymentId: string) {
    return this.paymentsService.getReceipt(paymentId);
  }
}
