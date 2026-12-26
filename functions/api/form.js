// Recebe contactos e registos da Jornada e grava directamente no CRM com service_role.
import { json, rest } from '../_lib/supabase.js';
import { sameOrigin, clientKey, rateLimit } from '../_lib/security.js';
const clean=(v,max)=>String(v??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').trim().slice(0,max);
export async function onRequestPost({request,env}) {
 if(!sameOrigin(request,env))return json({ok:false,code:'origem',error:'Pedido não permitido a partir deste endereço.'},403);
 let d; try { const raw=await request.text(); if(raw.length>8000)return json({ok:false,error:'O formulário é demasiado grande.'},413); d=JSON.parse(raw||'{}'); } catch { return json({ok:false,error:'Dados inválidos.'},400); }
 if(d.website)return json({ok:true});
 const ddi=clean(d.ddi,8).replace(/[^+0-9]/g,'');
 const local=clean(d.telefone,30).replace(/[^0-9]/g,'');
 const digits=(ddi.replace(/[^0-9]/g,'')+local).replace(/^0+(?=\d)/,'');
 const mail=clean(d.email,160).toLowerCase(), temMail=/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail);
 if(digits.length>15||(digits.length<7&&(local||!temMail)))return json({ok:false,error:'Indica um número de telefone válido, incluindo o indicativo do país.'},400);
 const phone=digits.length>=7?'+'+digits:null, origin=!d.mensagem&&/jornada/i.test(String(d.origem||''))?'jornada-registo':'site-contacto';
 const message=origin==='jornada-registo'?'Registo de interesse na Jornada do Criador'+(d.pais?' ('+clean(d.pais,60)+')':''):['Assunto: '+clean(d.assunto,120),clean(d.mensagem,3000)].filter(Boolean).join('\n');
 const lim=await rateLimit(env,await clientKey(request,'form'),8,600);
 if(!lim.ok)return json({ok:false,code:'limite',error:'Enviaste muitas mensagens seguidas. Tenta novamente daqui a alguns minutos.'},429);
 const name=clean(d.nome,120)||null,email=temMail?mail:null, norm=phone?digits:null;
 try {
   // Evita depender da RPC register_site_contact, que pode não existir em projectos
   // onde a migração schema-v2 (propositadamente não usada) nunca foi aplicada.
   const busca=(c,v)=>rest(env,'contacts',{query:'?'+c+'='+encodeURIComponent(v)+'&select=id,name,email,phone,phone_norm&limit=1'});
   let found=email?await busca('email','ilike.'+email.replace(/[\\%_*]/g,'\\$&')):{ok:true,data:[]};
   if(found.ok&&!found.data?.length&&norm)found=await busca('phone_norm','eq.'+norm);
   if(!found.ok)throw new Error('Não foi possível consultar o CRM ('+found.status+').');
   let contactId=Array.isArray(found.data)&&found.data[0]?.id;
   if(contactId){
     const upd=await rest(env,'contacts',{method:'PATCH',query:'?id=eq.'+encodeURIComponent(contactId),body:{name:name||found.data[0].name,email:email||found.data[0].email,phone:found.data[0].phone||phone,phone_norm:found.data[0].phone_norm||norm,last_contact_at:new Date().toISOString()},prefer:'return=minimal'});
     if(!upd.ok)throw new Error('Não foi possível actualizar o contacto ('+upd.status+').');
   } else {
     const ins=await rest(env,'contacts',{method:'POST',query:'?select=id',body:{name,phone,phone_norm:norm,email,origin,status:'novo_lead'},prefer:'return=representation'});
     if(!ins.ok)throw new Error('Não foi possível criar o contacto ('+ins.status+'): '+JSON.stringify(ins.data));
     contactId=Array.isArray(ins.data)?ins.data[0]?.id:null;
   }
   if(!contactId)throw new Error('O CRM não devolveu o identificador do contacto.');
   if(message){const ir=await rest(env,'interactions',{method:'POST',body:{contact_id:contactId,channel:'site',direction:'entrada',body:message},prefer:'return=minimal'});if(!ir.ok)throw new Error('O contacto foi guardado, mas a mensagem não foi registada ('+ir.status+').');}
   return json({ok:true});
 } catch(e) {
   // A causa real vai para o log do Cloudflare e para o Diagnóstico do painel; ao visitante só uma mensagem simples.
   const m=String(e&&e.message||'');console.error('form:',m.slice(0,300));
   const cfgProblem=m==='config'||/\((401|403)\)/.test(m);
   return json({ok:false,code:cfgProblem?'config':'crm',error:cfgProblem?'O envio de mensagens está temporariamente indisponível. Tenta novamente mais tarde.':'Não foi possível enviar a mensagem. Tenta novamente dentro de instantes.'},500);
 }
}

// Outros sites autorizados (variável LEADS_ORIGINS) precisam de CORS.
export const onRequestOptions=({request,env})=>new Response(null,{status:sameOrigin(request,env)?204:403,headers:{'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'}});
