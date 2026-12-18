import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-legal',
  standalone: true,
  imports: [RouterLink],
  template: `
  <div class="ft legal">
    <header class="legal__top">
      <a routerLink="/" class="legal__brand">{{ brand }}</a>
      <nav>
        <a routerLink="/privacidad" [class.on]="page === 'privacidad'">Privacidad</a>
        <a routerLink="/terminos" [class.on]="page === 'terminos'">Términos</a>
      </nav>
    </header>

    <main class="legal__body">
      @if (page === 'privacidad') {
        <h1 class="ft-h1">Política de privacidad</h1>
        <p class="legal__date">Última actualización: {{ updated }}</p>

        <p>{{ brand }} ofrece invitaciones digitales y un servicio de álbum de fotos para eventos: los invitados escanean un código QR y suben sus fotos, que se guardan directamente en la carpeta de Google Drive u OneDrive de los anfitriones del evento. Esta política explica qué datos tratamos y para qué.</p>

        <h2>1. Datos que tratamos</h2>
        <ul>
          <li><b>Anfitriones (novios o clientes):</b> nombre del evento, fecha, un código de acceso de 6 dígitos (guardado solo como hash) y, si conectan su nube, el correo de la cuenta conectada y el permiso de acceso que Google o Microsoft nos entrega para subir las fotos.</li>
          <li><b>Invitados:</b> el nombre que escriban de forma opcional al subir fotos y la dirección IP desde la que suben, que usamos solo para evitar abusos.</li>
          <li><b>Fotos:</b> las fotos se transfieren en el momento a la carpeta de los anfitriones. No las almacenamos en nuestros servidores ni conservamos copias.</li>
        </ul>

        <h2>2. Uso de datos de Google</h2>
        <p>Cuando los anfitriones conectan Google Drive, solicitamos únicamente estos permisos:</p>
        <ul>
          <li><code>drive.file</code>: crear una carpeta para el álbum y subir a ella las fotos de los invitados. Con este permiso solo podemos acceder a los archivos que la propia aplicación crea; no podemos ver, listar ni modificar ningún otro archivo del Drive.</li>
          <li><code>openid</code> y <code>email</code>: mostrar en el panel qué cuenta quedó conectada.</li>
        </ul>
        <p>No usamos los datos de Google para publicidad, no los vendemos, no los usamos para entrenar modelos de inteligencia artificial y no los compartimos con terceros salvo lo necesario para prestar el servicio. El uso y la transferencia a cualquier otra aplicación de la información recibida de las API de Google se ajustan a la <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener">Política de Datos de Usuario de los Servicios de API de Google</a>, incluidos los requisitos de Uso Limitado.</p>

        <h2>3. Dónde se guardan los datos</h2>
        <p>Los datos del álbum (nombre, fecha, código en hash, cuenta conectada y permiso de acceso) se guardan en una base de datos alojada en Supabase. El permiso de acceso solo es legible por nuestro servidor. La aplicación web se sirve desde Vercel.</p>

        <h2>4. Cuánto tiempo los conservamos</h2>
        <p>El acceso al álbum vence un mes después de crearse. Los anfitriones pueden desconectar su cuenta en cualquier momento desde su panel, o revocar el permiso desde <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener">myaccount.google.com/permissions</a>. Al desconectar borramos el permiso de acceso guardado. Las fotos que ya están en su Drive son suyas y no las tocamos.</p>

        <h2>5. Tus derechos</h2>
        <p>Podés pedirnos que eliminemos los datos de un álbum o de tu cuenta conectada{{ contactEmail ? ' escribiendo a ' + contactEmail : ' a través de los canales de contacto de ' + brand }}.</p>

        <h2>6. Contacto</h2>
        <p>
          @if (contactEmail) {
            <a [href]="'mailto:' + contactEmail">{{ contactEmail }}</a>
          } @else {
            {{ brand }} · <a href="https://www.techsolutionsgt.dev/" target="_blank" rel="noopener">techsolutionsgt.dev</a>
          }
        </p>
      } @else {
        <h1 class="ft-h1">Términos del servicio</h1>
        <p class="legal__date">Última actualización: {{ updated }}</p>

        <h2>1. El servicio</h2>
        <p>{{ brand }} permite a los anfitriones de un evento recibir las fotos de sus invitados en su propia carpeta de Google Drive u OneDrive, mediante un enlace y un código QR, y gestionar el álbum desde un portal con un código de acceso.</p>

        <h2>2. Código de acceso</h2>
        <p>El código de 6 dígitos es personal y vale un mes desde que se genera. Quien lo tenga puede administrar el álbum, así que no lo compartas con los invitados.</p>

        <h2>3. Fotos y contenido</h2>
        <ul>
          <li>Cada invitado es responsable de las fotos que sube y declara que tiene derecho a compartirlas.</li>
          <li>Al subirlas, el invitado autoriza que se guarden en la carpeta de los anfitriones del evento.</li>
          <li>No está permitido subir contenido ilegal, ofensivo o ajeno al evento. Los anfitriones pueden pausar la recepción en cualquier momento.</li>
          <li>Se aceptan hasta 15 fotos por carga y hasta 50 MB por foto.</li>
        </ul>

        <h2>4. Servicios de terceros</h2>
        <p>El almacenamiento de las fotos depende de Google Drive u OneDrive y está sujeto a sus propios términos y al espacio disponible en la cuenta de los anfitriones.</p>

        <h2>5. Disponibilidad</h2>
        <p>Hacemos lo posible para que el servicio funcione durante el evento, pero puede verse afectado por la conexión a internet de los invitados o por interrupciones de terceros. Recomendamos a los anfitriones probar el enlace antes del evento.</p>

        <h2>6. Cambios</h2>
        <p>Podemos actualizar estos términos; la fecha de arriba indica la versión vigente.</p>

        <h2>7. Contacto</h2>
        <p>
          @if (contactEmail) {
            <a [href]="'mailto:' + contactEmail">{{ contactEmail }}</a>
          } @else {
            {{ brand }} · <a href="https://www.techsolutionsgt.dev/" target="_blank" rel="noopener">techsolutionsgt.dev</a>
          }
        </p>
      }
    </main>
  </div>
  `,
  styles: [`
    .legal { min-height: 100vh; background: #F7F8F2; }
    .legal__top { background: #fff; border-bottom: 1px solid #E3E7D6; padding: 16px clamp(18px, 4vw, 40px); display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
    .legal__brand { font-family: 'Cormorant Garamond', serif; font-size: 22px; font-weight: 600; color: #2F3820; text-decoration: none; }
    nav { display: flex; gap: 18px; font-size: 14px; }
    nav a { color: #5E6450; text-decoration: none; }
    nav a.on { color: #2F3820; font-weight: 600; }
    .legal__body { max-width: 760px; margin: 0 auto; padding: 40px clamp(18px, 4vw, 40px) 72px; font-size: 15px; line-height: 1.7; }
    .legal__body .ft-h1 { font-size: 40px; }
    .legal__date { color: #5E6450; font-size: 13px; margin: 6px 0 24px; }
    h2 { font-family: 'Cormorant Garamond', serif; font-size: 24px; font-weight: 600; margin: 28px 0 8px; color: #2F3820; }
    p { margin: 0 0 12px; }
    ul { margin: 0 0 12px; padding-left: 20px; }
    li { margin-bottom: 6px; }
    code { background: #EEF1E6; padding: 1px 6px; border-radius: 4px; font-size: 13px; }
  `],
})
export class LegalComponent {
  page: 'privacidad' | 'terminos' = inject(ActivatedRoute).snapshot.data['page'];
  brand = environment.brand;
  contactEmail = (environment as { contactEmail?: string }).contactEmail ?? '';
  updated = '18 de diciembre de 2026';
}
