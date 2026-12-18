import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { PhotoAlbumPublic, PhotosService, compressImage, initials, photoError, weddingDate } from '../../core/photos.service';

interface Pick {
  file: File;
  url: string;
  done: boolean;
}

type State = 'loading' | 'missing' | 'closed' | 'notready' | 'error' | 'ready' | 'uploading' | 'done';

const GUEST_KEY = 'ft_guest_name';

@Component({
  selector: 'app-fotos-subir',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './subir.component.html',
})
export class SubirComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private photos = inject(PhotosService);

  slug = '';
  guest = '';
  state = signal<State>('loading');
  album = signal<PhotoAlbumPublic | null>(null);
  picks = signal<Pick[]>([]);
  notice = signal('');
  error = signal('');
  uploaded = signal(0);
  total = signal(0);
  lastCount = signal(0);

  max = computed(() => this.album()?.max_per_batch ?? 15);
  monogram = computed(() => {
    const a = this.album();
    return a ? (a.monogram || initials(a.title)) : '';
  });
  date = computed(() => weddingDate(this.album()?.event_date));
  pending = computed(() => this.picks().filter(p => !p.done));
  full = computed(() => this.picks().length >= this.max());
  progress = computed(() => (this.total() ? Math.round((this.uploaded() / this.total()) * 100) : 0));

  async ngOnInit() {
    this.slug = this.route.snapshot.paramMap.get('slug') ?? '';
    try { this.guest = localStorage.getItem(GUEST_KEY) ?? ''; } catch { }
    try {
      const a = await this.photos.album(this.slug);
      if (!a) { this.state.set('missing'); return; }
      this.album.set(a);
      this.state.set(!a.is_open ? 'closed' : a.is_ready ? 'ready' : 'notready');
    } catch (e) {
      this.error.set(photoError(e));
      this.state.set('error');
    }
  }

  ngOnDestroy() {
    this.picks().forEach(p => URL.revokeObjectURL(p.url));
  }

  onPick(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const files = Array.from(input.files ?? []).filter(f => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
    input.value = '';
    this.notice.set('');
    this.error.set('');
    if (this.picks().some(p => p.done)) this.clear();
    const room = this.max() - this.picks().length;
    if (files.length > room) {
      this.notice.set(`Agregamos ${room} de ${files.length}: el máximo es ${this.max()} fotos por carga. Las demás las podés subir en la siguiente.`);
    }
    const added = files.slice(0, Math.max(0, room)).map(file => ({ file, url: URL.createObjectURL(file), done: false }));
    this.picks.update(list => [...list, ...added]);
  }

  remove(i: number) {
    const p = this.picks()[i];
    if (p) URL.revokeObjectURL(p.url);
    this.picks.update(list => list.filter((_, idx) => idx !== i));
    this.notice.set('');
  }

  clear() {
    this.picks().forEach(p => URL.revokeObjectURL(p.url));
    this.picks.set([]);
    this.notice.set('');
  }

  async upload() {
    const todo = this.pending();
    if (!todo.length) return;
    this.state.set('uploading');
    this.error.set('');
    this.notice.set('');
    this.uploaded.set(0);
    this.total.set(todo.length);
    const name = this.guest.trim();
    try { localStorage.setItem(GUEST_KEY, name); } catch { }

    try {
      const { batch_id } = await this.photos.startBatch(this.slug, todo.length, name);
      const queue = [...todo];
      const worker = async () => {
        while (queue.length) {
          const item = queue.shift()!;
          const blob = await compressImage(item.file);
          await this.photos.uploadToDrive(batch_id, blob, item.file.name);
          item.done = true;
          this.picks.update(list => [...list]);
          this.uploaded.update(n => n + 1);
        }
      };
      await Promise.all(Array.from({ length: Math.min(3, todo.length) }, worker));
      this.lastCount.set(todo.length);
      this.clear();
      this.state.set('done');
    } catch (e) {
      const sent = this.uploaded();
      this.error.set(sent
        ? `Se subieron ${sent} de ${todo.length}. ${photoError(e)} Tocá "Subir" para enviar las que faltan.`
        : photoError(e));
      this.picks.update(list => list.filter(p => !p.done));
      this.state.set(this.album()?.is_open ? 'ready' : 'closed');
    }
  }

  again() {
    this.state.set('ready');
  }
}
