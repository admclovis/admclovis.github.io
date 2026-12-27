(() => {
  "use strict";
  const lock = Object.freeze({"salt":"VU53t7ujqE11bZA9HXCUbw==","iv":"9c27o6Eg7AhDBAs9","ciphertext":"DOcYUARoevQ71u2z5YeqD5Wmm0vYjBdTmpbklWyrbAwLTzkk/L9VS9L9ZKjLVrv96vaC4JKDWg==","iterations":600000});
  const button = document.getElementById("staff-access-link");
  const dialog = document.getElementById("staff-access-dialog");
  const form = document.getElementById("staff-access-form");
  const input = document.getElementById("staff-access-password");
  const status = document.getElementById("staff-access-status");
  const submit = document.getElementById("staff-access-submit");
  const close = document.getElementById("staff-access-close");
  const toBytes = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
  let busy = false;
  let generation = 0;
  button.addEventListener("click", () => {
    status.textContent = "";
    input.value = "";
    dialog.showModal();
    input.focus();
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    generation++;
    status.textContent = "";
    input.value = "";
    busy = false;
    submit.disabled = false;
    button.focus();
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || !input.value.trim()) return;
    const attempt = ++generation;
    busy = true;
    submit.disabled = true;
    status.textContent = "Verificando...";
    try {
      if (!window.isSecureContext || !crypto.subtle) {
        throw new Error("secure_context_required");
      }
      const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(input.value.trim().toUpperCase()), "PBKDF2", false, ["deriveKey"]);
      const key = await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt:toBytes(lock.salt),iterations:lock.iterations}, raw, {name:"AES-GCM",length:256}, false, ["decrypt"]);
      const result = await crypto.subtle.decrypt({name:"AES-GCM",iv:toBytes(lock.iv),tagLength:128}, key, toBytes(lock.ciphertext));
      const url = new URL(new TextDecoder().decode(result));
      if (url.origin !== "https://admclovis.github.io" || url.username || url.password) throw new Error("invalid_destination");
      if (generation !== attempt || !dialog.open) return;
      status.textContent = "Acesso liberado.";
      input.value = "";
      location.assign(url.href);
    } catch (error) {
      if (generation !== attempt || !dialog.open) return;
      status.textContent = error.message === "secure_context_required" ? "Abra o portal por HTTPS." : "Senha incorreta. Tente novamente.";
      input.select();
    } finally {
      if (generation === attempt) {busy = false; submit.disabled = false;}
    }
  });
})();
