import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SOCIAL_LINKS, SocialLinks } from '../../../content/site-profile.content';

@Component({
  selector: 'app-social-links',
  standalone: true,
  imports: [],
  templateUrl: './social-links.component.html',
  styleUrl: './social-links.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SocialLinksComponent {
  protected readonly links: SocialLinks = SOCIAL_LINKS;
}
