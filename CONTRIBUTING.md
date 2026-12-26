# Contribuire a PS5 Web Experience

Grazie per l'interesse! Questo progetto è nato come esperimento e i contributi sono benvenuti.

## Segnalare un problema

Apri una **issue** descrivendo:

- cosa hai fatto (passi per riprodurre);
- cosa ti aspettavi e cosa è successo invece;
- browser, sistema operativo e dispositivo (desktop / tablet / smartphone).

Per problemi legati all'emulazione, indica il sistema retro e il gioco utilizzato, **senza allegare ROM o BIOS**.

## Proporre una modifica

1. Fai un **fork** del repository e crea un branch descrittivo (`fix/store-filtri`, `feat/nuovo-gioco`).
2. Mantieni lo stile del codice esistente: TypeScript tipizzato, componenti React funzionali e CSS scritto a mano.
3. Verifica che build e type-check passino prima di aprire la pull request:

   ```bash
   npm run build
   ```

4. Apri la **pull request** spiegando *cosa* cambia e *perché*.

## Cosa non includere

- **ROM, BIOS o file di giochi protetti da copyright**: non vengono mai accettati nel repository.
- Credenziali, chiavi API o dati personali.
- Dipendenze non necessarie o formattazioni massive di file non correlati alla modifica.

## Licenza dei contributi

Inviando una pull request accetti che il tuo contributo venga distribuito sotto la licenza
[MIT](LICENSE) del progetto.
