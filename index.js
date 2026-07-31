
        const destinations = [
            { name: 'Bariloche', url: 'https://nocheydiaturismo.com/paquetes?destino=Bariloche' },
            { name: 'Bariloche - El Bolsón - Esquel', url: 'https://nocheydiaturismo.com/paquetes?destino=Bariloche%20-%20El%20Bols%C3%B3n%20-%20Esquel' },
            { name: 'Búzios y Arraial Do Cabo', url: 'https://nocheydiaturismo.com/paquetes?destino=B%C3%BAzios%20y%20Arraial%20Do%20Cabo' },
            { name: 'Cabo Frío y Río de Janeiro', url: 'https://nocheydiaturismo.com/paquetes?destino=Cabo%20Fr%C3%ADo%20y%20R%C3%ADo%20de%20Janeiro' },
            { name: 'Calafate - Ushuaia', url: 'https://nocheydiaturismo.com/paquetes?destino=Calafate%20-%20Ushuaia' },
            { name: 'Camboriú', url: 'https://nocheydiaturismo.com/paquetes?destino=Cambori%C3%BA' },
            { name: 'Catamarca y Termas de Fiambalá', url: 'https://nocheydiaturismo.com/paquetes?destino=Catamarca%20y%20Termas%20de%20Fiambal%C3%A1' },
            { name: 'Cataratas del Iguazú', url: 'https://nocheydiaturismo.com/paquetes?destino=Cataratas%20del%20Iguaz%C3%BA' },
            { name: 'Chilecito - Termas de Fiambalá y Antofagasta', url: 'https://nocheydiaturismo.com/paquetes?destino=Chilecito%20-%20Termas%20de%20Fiambal%C3%A1%20y%20Antofagasta' },
            { name: 'Ciudades Imperiales y Polonia', url: 'https://nocheydiaturismo.com/paquetes?destino=Ciudades%20Imperiales%20y%20Polonia' },
            { name: 'Esquel y Campo de Tulipanes', url: 'https://nocheydiaturismo.com/paquetes?destino=Esquel%20y%20Campo%20de%20Tulipanes' },
            { name: 'Europa Turística', url: 'https://nocheydiaturismo.com/paquetes?categoria=europa' },
            { name: 'Florianópolis', url: 'https://nocheydiaturismo.com/paquetes?destino=Florian%C3%B3polis' },
            { name: 'Glaciares y Chaltén', url: 'https://nocheydiaturismo.com/paquetes?destino=Glaciares%20y%20Chalt%C3%A9n' },
            { name: 'Gramado - Canela', url: 'https://nocheydiaturismo.com/paquetes?destino=Gramado%20-%20Canela' },
            { name: 'Jujuy y Humahuaca', url: 'https://nocheydiaturismo.com/paquetes?destino=Jujuy%20y%20Humahuaca' },
            { name: 'La Falda', url: 'https://nocheydiaturismo.com/paquetes?destino=La%20Falda' },
            { name: 'Maceio', url: 'https://nocheydiaturismo.com/paquetes?destino=Maceio' },
            { name: 'Maceio y Maragogi', url: 'https://nocheydiaturismo.com/paquetes?destino=Maceio%20y%20Maragogi' },
            { name: 'Mar de Ajó', url: 'https://nocheydiaturismo.com/paquetes?destino=Mar%20de%20Aj%C3%B3' },
            { name: 'Mar del Plata', url: 'https://nocheydiaturismo.com/paquetes?destino=Mar%20del%20Plata' },
            { name: 'Mar del Plata con Tandil', url: 'https://nocheydiaturismo.com/paquetes?destino=Mar%20del%20Plata%20con%20Tandil' },
            { name: 'Maragogi', url: 'https://nocheydiaturismo.com/paquetes?destino=Maragogi' },
            { name: 'Mendoza - San Rafael', url: 'https://nocheydiaturismo.com/paquetes?destino=Mendoza%20-%20San%20Rafael' },
            { name: 'Mendoza con Termas de Cacheuta', url: 'https://nocheydiaturismo.com/paquetes?destino=Mendoza%20con%20Termas%20de%20Cacheuta' },
            { name: 'Merlo', url: 'https://nocheydiaturismo.com/paquetes?destino=Merlo' },
            { name: 'Natal y Pipa', url: 'https://nocheydiaturismo.com/paquetes?destino=Natal%20y%20Pipa' },
            { name: 'Norte Argentino con Jujuy', url: 'https://nocheydiaturismo.com/paquetes?destino=Norte%20Argentino%20con%20Jujuy' },
            { name: 'Porto Seguro y Arraial D\'Ajuda', url: 'https://nocheydiaturismo.com/paquetes?destino=Porto%20Seguro%20y%20Arraial%20D%27Ajuda' },
            { name: 'Puerto Madryn', url: 'https://nocheydiaturismo.com/paquetes?destino=Puerto%20Madryn' },
            { name: 'Ruta 40 al Sur', url: 'https://nocheydiaturismo.com/paquetes?destino=Ruta%2040%20al%20Sur' },
            { name: 'Salta y Cafayate', url: 'https://nocheydiaturismo.com/paquetes?destino=Salta%20y%20Cafayate' },
            { name: 'San Bernardo', url: 'https://nocheydiaturismo.com/paquetes?destino=San%20Bernardo' },
            { name: 'San Juan', url: 'https://nocheydiaturismo.com/paquetes?destino=San%20Juan' },
            { name: 'San Juan y Calingasta', url: 'https://nocheydiaturismo.com/paquetes?destino=San%20Juan%20y%20Calingasta' },
            { name: 'San Luis y Sierra de las Quijadas y La Carolina', url: 'https://nocheydiaturismo.com/paquetes?destino=San%20Luis%20y%20Sierra%20de%20las%20Quijadas%20y%20La%20Carolina' },
            { name: 'San Martín con Esquel', url: 'https://nocheydiaturismo.com/paquetes?destino=San%20Mart%C3%ADn%20con%20Esquel' },
            { name: 'San Martín de los Andes', url: 'https://nocheydiaturismo.com/paquetes?destino=San%20Mart%C3%ADn%20de%20los%20Andes' },
            { name: 'San Rafael y Reyunos', url: 'https://nocheydiaturismo.com/paquetes?destino=San%20Rafael%20y%20Reyunos' },
            { name: 'Talampaya - Valle de la Luna y Sierra de las Quijadas', url: 'https://nocheydiaturismo.com/paquetes?destino=Talampaya%20-%20Valle%20de%20la%20Luna%20y%20Sierra%20de%20las%20Quijadas' },
            { name: 'Talampaya y Valle de la Luna', url: 'https://nocheydiaturismo.com/paquetes?destino=Talampaya%20y%20Valle%20de%20la%20Luna' },
            { name: 'Termas de Federación', url: 'https://nocheydiaturismo.com/paquetes?destino=Termas%20de%20Federaci%C3%B3n' },
            { name: 'Termas de Río Hondo', url: 'https://nocheydiaturismo.com/paquetes?destino=Termas%20de%20R%C3%ADo%20Hondo' },
            { name: 'Ushuaia', url: 'https://nocheydiaturismo.com/paquetes?destino=Ushuaia' },
            { name: 'Villa Carlos Paz', url: 'https://nocheydiaturismo.com/paquetes?destino=Villa%20Carlos%20Paz' },
            { name: 'Villa Gesell', url: 'https://nocheydiaturismo.com/paquetes?destino=Villa%20Gesell' },
            { name: 'Villa Giardino', url: 'https://nocheydiaturismo.com/paquetes?destino=Villa%20Giardino' }
        ];

        const destinationsContainer = document.getElementById('destinations-list');

        if (destinationsContainer) {
            destinationsContainer.innerHTML = destinations.map((destination, index) => {
                const price = `Desde $${(1299 + index * 180).toLocaleString('es-AR')}`;
                const image = `https://source.unsplash.com/featured/1200x800/?${encodeURIComponent(destination.name)}`;
                const whatsappMessage = encodeURIComponent(`Hola, quiero consultar por el destino ${destination.name}.`);
                const whatsappUrl = `https://wa.me/5491139020871?text=${whatsappMessage}`;

                return `
                    <a class="destination-card" href="${whatsappUrl}" target="_blank" rel="noopener noreferrer">
                        <img class="destination-img" src="${image}" alt="${destination.name}">
                        <div class="destination-info">
                            <span class="destination-badge">Paquetes</span>
                            <h3>${destination.name}</h3>
                            <p>Paquetes completos para disfrutar de ${destination.name} con alojamiento, traslados y experiencias inolvidables.</p>
                            <div class="price">${price}</div>
                        </div>
                    </a>
                `;
            }).join('');
        }

        // Navegación suave
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });

        // Envío del formulario a Google Sheets
        const form = document.querySelector('.contact-form');
        const submitButton = form.querySelector('button[type="submit"]');
        const originalButtonText = submitButton.textContent;

        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            // Cambiar el botón a estado de carga
            submitButton.disabled = true;
            submitButton.textContent = 'Enviando...';
            submitButton.style.opacity = '0.7';
            
            // Recopilar datos del formulario
            const formData = new FormData(form);
            const data = {
                nombre: formData.get('name'),
                email: formData.get('email'),
                telefono: formData.get('phone'),
                destino: formData.get('destination'),
                mensaje: formData.get('message'),
                fecha: new Date().toLocaleString('es-AR')
            };
            
            // URL de tu Google Apps Script Web App
            // REEMPLAZA ESTA URL con la URL de tu script después de desplegarlo
            const scriptURL = 'TU_URL_DE_GOOGLE_APPS_SCRIPT_AQUI';
            
            try {
                const response = await fetch(scriptURL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(data)
                });
                
                // Mostrar mensaje de éxito
                alert('¡Gracias por tu consulta! Nos pondremos en contacto contigo pronto.');
                form.reset();
                
            } catch (error) {
                console.error('Error:', error);
                alert('Hubo un error al enviar el formulario. Por favor, intenta nuevamente.');
            } finally {
                // Restaurar el botón
                submitButton.disabled = false;
                submitButton.textContent = originalButtonText;
                submitButton.style.opacity = '1';
            }
        });
    