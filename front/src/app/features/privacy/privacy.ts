
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Location } from '@angular/common';

@Component({
    selector: 'app-privacy',
    standalone: true,
    imports: [RouterLink],
    templateUrl: './privacy.html',
    styleUrl: './privacy.css',
})
export class Privacy {

    constructor(private location: Location) { }

    goBack(): void {
        this.location.back();
    }

    readonly lastUpdated = 'Octubre de 2026';
}