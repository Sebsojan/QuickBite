<script setup lang="ts">
import {useRouter} from 'vue-router'
import EmailCheck from '../rider/EmailCheck.vue'
const router=useRouter()
</script>
<template>
  <main class="login">
    <div class="scene">
      <img src="../../assets/admin/logo.webp" alt="QuickBite" />
    </div>
    <section>
      <form @submit.prevent><svg class="lock" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="4" y="10" width="16" height="12" rx="3"/>
          <path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v3"/>
          <circle cx="12" cy="15" r=".7"/>
        </svg>
        <h1>Admin sign in</h1>
        <EmailCheck role="admin" @verified="router.replace('/admin/dashboard')"/>
<footer>Authorized staff only</footer>
      </form>
    </section>
  </main>
</template>

<style scoped>
@font-face{font-family:QB;src:url('../../assets/admin/regular.woff2');font-display:swap}
@font-face{font-family:QB;src:url('../../assets/admin/bold.woff2');font-weight:700;font-display:swap}
:global(body:has(.login)){margin:0}
.login,.login *{box-sizing:border-box}
.login{display:grid;grid-template-columns:51% 49%;min-height:100vh;min-height:100dvh;
  font:16px/1.5 QB,system-ui,sans-serif;color:#19191d;background:#fff;--red:#c50030}
.scene{background:#ffdac3 url('../../assets/admin/rider.webp') 46% 75%/cover no-repeat}
.scene img{display:block;width:55%;max-width:390px;margin:4% 0 0 6%}
section{display:grid;place-items:center;padding:44px 10%}
form{width:min(100%,460px);min-width:0}
svg{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;width:24px;display:block}
.lock{color:var(--red);width:48px}
h1{font-size:clamp(32px,3.4vw,46px);letter-spacing:-.045em;line-height:1.2;margin:12px 0 32px}
form>label{display:block;margin:21px 0 8px;font-weight:700}
input,button{font:inherit;color:inherit}
input:not([type=checkbox]){height:54px;border:1.4px solid #54545b;background:white;border-radius:10px;
  width:100%;padding:0 16px}
input::placeholder{color:#676773}
button{background:none;border:0;padding:0;cursor:pointer}
:focus-visible{outline:3px solid #e25574;outline-offset:3px}
.secret{position:relative}
.secret #password{padding-right:54px}
.secret button{position:absolute;inset:0 0 0 auto;width:52px;display:grid;place-items:center}
.options,.options label{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.options{justify-content:space-between;margin:22px 0 28px;font-size:14px}
.options input{width:18px;height:18px;accent-color:var(--red);margin:0}
.options button{color:var(--red);font-weight:700}
.options button:hover{text-decoration:underline}
.submit{background:var(--red);width:100%;height:56px;color:white;font-size:19px;font-weight:700;border-radius:11px}
.submit:hover{background:#a70029}
footer{text-align:center;color:#62626c;margin-top:18px;font-size:14px}
p{background:#fff1f3;border-radius:8px;padding:12px;font-size:14px;overflow-wrap:anywhere}
[role=alert]{color:#a10026}
@media(max-width:800px),(max-aspect-ratio:1/1){
  .login{grid-template-columns:100%;grid-template-rows:auto 1fr}
  .scene{background:none}
  .scene img{width:196px;margin:24px auto 0}
  section{padding:20px 6% 44px}
  .lock{width:35px}
  h1{margin-bottom:22px}
  .options{font-size:13px}
}
</style>
