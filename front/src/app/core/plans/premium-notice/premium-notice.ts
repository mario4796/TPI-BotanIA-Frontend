import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PREMIUM_UPGRADE_ROUTE } from '../plan-entitlements.model';

@Component({
  selector: 'app-premium-notice',
  imports: [RouterLink],
  templateUrl: './premium-notice.html',
  styleUrl: './premium-notice.css',
})
export class PremiumNotice {
  readonly title = input('Función exclusiva de Plan Premium');
  readonly description = input(
    'Disponible con Plan Premium ($8.000 / 5 USD al mes).',
  );
  readonly badge = input('Plan Premium');
  readonly compact = input(false);
  readonly upgradeRoute = PREMIUM_UPGRADE_ROUTE;
}
