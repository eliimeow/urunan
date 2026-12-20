<?php

namespace App\Exceptions;

use RuntimeException;

/** Tagihan ditolak Midtrans. Pesannya berasal dari Midtrans dan boleh dilihat donatur. */
class PaymentRejectedException extends RuntimeException
{
}
