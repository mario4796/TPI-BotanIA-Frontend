import {
  Component,
  computed,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CompatibilityDetailDto,
  LocationAreaCompatibilityDto,
  isIncompatibleRelationship,
  isSynergyRelationship,
} from '../../models/plant-compatibility.model';
import { HttpErrorResponse } from '@angular/common/http';
import { PlantCompatibilityService } from '../../services/plant-compatibility.service';
import { AuthStore } from '../../../auth/services/auth.store';
import { PlanEntitlementsStore } from '../../../../core/plans/plan-entitlements.store';
import { PremiumNotice } from '../../../../core/plans/premium-notice/premium-notice';
import { PremiumActionService } from '../../../../layouts/actions-premium-modal/actions-premium-modal';

@Component({
  selector: 'app-plant-compatibility',
  imports: [FormsModule, PremiumNotice],
  templateUrl: './plant-compatibility.html',
  styleUrl: './plant-compatibility.css',
})
export class PlantCompatibility implements OnInit, OnChanges {
  private readonly compatibilityService = inject(PlantCompatibilityService);
  private readonly authStore = inject(AuthStore, { optional: true });
  private readonly planEntitlements = inject(PlanEntitlementsStore, { optional: true });
  private readonly premiumAction = inject(PremiumActionService);

  readonly isPremium = computed(
    () => this.planEntitlements?.isPremium() ?? this.authStore?.isPremium?.() ?? false,
  );
  readonly blockedByPlan = signal(false);

  @Input() scientificName = '';
  @Input() commonName = '';
  @Input() selectedRoom = '';
  @Input() locationId = '';
  @Input() stepNumber = 5;

  @Output() roomSelected = new EventEmitter<string>();
  @Output() continuar = new EventEmitter<string>();
  @Output() atras = new EventEmitter<void>();

  readonly areas = signal<LocationAreaCompatibilityDto[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly currentRoom = signal('');
  readonly evaluatedSpecies = signal('');
  readonly isEditingSpecies = signal(false);
  readonly showIncompatibleModal = signal(false);
  readonly conflictingDetails = signal<CompatibilityDetailDto[]>([]);

  ngOnInit(): void {
    this.currentRoom.set(this.selectedRoom);

    if (!this.isPremium()) {
      this.blockedByPlan.set(true);
      this.loading.set(false);
      this.areas.set([]);
      return;
    }

    const initialQuery = this.scientificName.trim();
    this.evaluatedSpecies.set(initialQuery);
    if (initialQuery) {
      this.loadCompatibility(initialQuery);
    } else {
      this.loading.set(false);
      this.areas.set([]);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedRoom']) {
      this.currentRoom.set(changes['selectedRoom'].currentValue ?? '');
    }

    if (!this.isPremium()) {
      this.blockedByPlan.set(true);
      this.loading.set(false);
      this.areas.set([]);
      this.error.set(false);
      return;
    }

    if (
      (changes['scientificName'] && !changes['scientificName'].firstChange) ||
      (changes['commonName'] && !changes['commonName'].firstChange) ||
      (changes['locationId'] && !changes['locationId'].firstChange)
    ) {
      const query = this.scientificName.trim();
      this.evaluatedSpecies.set(query);
      if (query && this.locationId) {
        this.loadCompatibility(query);
      } else if (!query) {
        this.loading.set(false);
        this.areas.set([]);
        this.error.set(false);
      }
    }
  }

  openCompatibilityModal(): void {
    this.premiumAction.open({ action: 'compatibility' });
  }

  loadCompatibility(queryOverride?: string): void {
    const query = (queryOverride ?? this.evaluatedSpecies() ?? this.scientificName).trim();

    if (!this.isPremium()) {
      this.loading.set(false);
      this.areas.set([]);
      this.error.set(false);
      this.blockedByPlan.set(true);
      return;
    }

    this.blockedByPlan.set(false);

    if (!query) {
      this.loading.set(false);
      this.areas.set([]);
      return;
    }

    if (!this.locationId) {
      this.loading.set(false);
      this.areas.set([]);
      this.error.set(true);
      return;
    }

    this.evaluatedSpecies.set(query);
    this.isEditingSpecies.set(false);
    this.loading.set(true);
    this.error.set(false);

    this.compatibilityService.evaluateByScientificName(query, this.locationId).subscribe({
      next: (result) => {
        this.areas.set(result);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 403) {
          this.areas.set([]);
          this.error.set(false);
          this.blockedByPlan.set(true);
          this.loading.set(false);
          this.planEntitlements?.refresh();
          return;
        }
        // Una especie aún no cargada en la tabla no impide guardar la ficha.
        if (error.status === 404) {
          this.areas.set([]);
          this.error.set(false);
          this.loading.set(false);
          return;
        }
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  toggleEditSpecies(): void {
    this.isEditingSpecies.set(!this.isEditingSpecies());
  }

  isSynergy(type: string): boolean {
    return isSynergyRelationship(type);
  }

  isIncompatible(type: string): boolean {
    return isIncompatibleRelationship(type);
  }

  hasIncompatibility(area: LocationAreaCompatibilityDto): boolean {
    return area.details.some((d) => this.isIncompatible(d.relationshipType));
  }

  hasSynergy(area: LocationAreaCompatibilityDto): boolean {
    return area.details.some((d) => this.isSynergy(d.relationshipType));
  }

  isNeutral(area: LocationAreaCompatibilityDto): boolean {
    return area.details.length === 0;
  }

  areaDisplayName(name: string): string {
    return name
      .replace(/\s*[-–—]\s*(sinergia|conflicto|neutral)\s*$/i, '')
      .trim();
  }

  isSelected(areaName: string): boolean {
    return this.currentRoom().trim().toLowerCase() === areaName.trim().toLowerCase();
  }

  selectArea(areaName: string): void {
    this.currentRoom.set(areaName);
    this.roomSelected.emit(areaName);
  }

  onAtras(): void {
    this.atras.emit();
  }

  onContinuar(): void {
    if (!this.isPremium() || this.blockedByPlan()) {
      this.continuar.emit(this.currentRoom() || this.selectedRoom);
      return;
    }

    const currentName = this.currentRoom().trim().toLowerCase();
    const matchedArea = this.areas().find(
      (a) => a.locationName.trim().toLowerCase() === currentName,
    );

    if (matchedArea) {
      const conflicts = matchedArea.details.filter((d) => this.isIncompatible(d.relationshipType));
      if (conflicts.length > 0) {
        this.conflictingDetails.set(conflicts);
        this.showIncompatibleModal.set(true);
        return;
      }
    }

    this.continuar.emit(this.currentRoom());
  }

  confirmIncompatibleAndContinue(): void {
    this.showIncompatibleModal.set(false);
    this.continuar.emit(this.currentRoom());
  }

  closeModal(): void {
    this.showIncompatibleModal.set(false);
  }
}