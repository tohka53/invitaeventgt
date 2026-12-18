import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss'],
})
export class LandingComponent {
  i18n = inject(I18nService);
  brand = environment.brand;
  wa = environment.whatsapp;
  year = new Date().getFullYear();

  includes = [
    { icon: '⏱', t: 'inc.countdown.t', d: 'inc.countdown.d' },
    { icon: '✓', t: 'inc.rsvp.t', d: 'inc.rsvp.d' },
    { icon: '❀', t: 'inc.gallery.t', d: 'inc.gallery.d' },
    { icon: '📍', t: 'inc.map.t', d: 'inc.map.d' },
    { icon: '♪', t: 'inc.music.t', d: 'inc.music.d' },
    { icon: '🎁', t: 'inc.gifts.t', d: 'inc.gifts.d' },
    { icon: '🗓', t: 'inc.itinerary.t', d: 'inc.itinerary.d' },
    { icon: '↗', t: 'inc.whatsapp.t', d: 'inc.whatsapp.d' },
  ];

  photoSteps = [
    { t: 'photos.s1.t', d: 'photos.s1.d' },
    { t: 'photos.s2.t', d: 'photos.s2.d' },
    { t: 'photos.s3.t', d: 'photos.s3.d' },
  ];

  get whatsappLink(): string {
    const msg = this.i18n.lang() === 'es'
      ? 'Hola, quiero información sobre las invitaciones digitales'
      : 'Hi, I would like information about your digital invitations';
    return `https://wa.me/${this.wa}?text=${encodeURIComponent(msg)}`;
  }
}
