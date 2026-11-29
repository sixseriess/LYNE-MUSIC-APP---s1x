import { useCallback, useEffect, useState, type FormEvent } from "react";
import { SettingSection } from "../controls";
import { disconnectSocialAccount, getSocialApiUrl, getSocialToken, setSocialApiUrl, socialAuth, socialMediaUrl, socialRequest } from "@/shared/api/socialApi";

type Person = { id:string; username:string; avatar?:string; requestId?:string; createdAt?:string };
type Pin = { targetType:"user"|"playlist"; targetId:string; position:number; pinnedUsername?:string };
type Message = { id:string; senderId:string; senderUsername:string; body:string; createdAt:string };

function PersonAvatar({ person }: { person: Person }) {
  const src = socialMediaUrl(person.avatar);
  return src ? (
    <img src={src} alt="" className="h-8 w-8 shrink-0 rounded-full border border-border-primary object-cover" />
  ) : (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-bg-elevated text-[11px] font-semibold text-text-secondary">
      {(person.username || "L").slice(0, 1).toUpperCase()}
    </span>
  );
}

export function SocialTab() {
  const [apiUrl,setApiUrl]=useState(getSocialApiUrl());
  const [username,setUsername]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [register,setRegister]=useState(false);
  const [account,setAccount]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [friends,setFriends]=useState<Person[]>([]);
  const [incoming,setIncoming]=useState<Person[]>([]);
  const [outgoing,setOutgoing]=useState<Person[]>([]);
  const [query,setQuery]=useState("");
  const [results,setResults]=useState<Person[]>([]);
  const [pins,setPins]=useState<Pin[]>([]);
  const [playlistId,setPlaylistId]=useState("");
  const [activeFriend,setActiveFriend]=useState<Person|null>(null);
  const [conversationId,setConversationId]=useState("");
  const [messages,setMessages]=useState<Message[]>([]);
  const [draft,setDraft]=useState("");

  const loadSocial=useCallback(async()=>{
    const [friendData,pinData]=await Promise.all([
      socialRequest<{friends:Person[];incoming:Person[];outgoing:Person[]}>("/v1/social/friends"),
      socialRequest<{pins:Pin[]}>("/v1/social/pins")
    ]);
    setFriends(friendData.friends);setIncoming(friendData.incoming);setOutgoing(friendData.outgoing);setPins(pinData.pins);
  },[]);
  useEffect(()=>{if(getSocialToken()){void Promise.all([loadSocial(),socialRequest<{username:string}>("/v1/me")]).then(([,user])=>setAccount(user.username)).catch(e=>setError(e instanceof Error?e.message:"Could not load social account."));}},[loadSocial]);
  const connect=async(e:FormEvent)=>{
    e.preventDefault();setBusy(true);setError("");
    try{
      setSocialApiUrl(apiUrl);
      const user=await socialAuth(register?"register":"login",register?{username,email,password}:{username,password});
      setAccount(user.username);await loadSocial();
    }catch(e){setError(e instanceof Error?e.message:"Could not connect to LYNE.");}
    finally{setBusy(false);}
  };
  const searchUsers=async(value:string)=>{
    setQuery(value);
    if(value.trim().length<2){setResults([]);return;}
    try{const data=await socialRequest<{users:Person[]}>(`/v1/social/users?q=${encodeURIComponent(value.trim())}`);setResults(data.users);}catch(e){setError(e instanceof Error?e.message:"User search failed.");}
  };
  const requestFriend=async(person:Person)=>{
    try{await socialRequest("/v1/social/friend-requests",{method:"POST",body:JSON.stringify({username:person.username})});setResults([]);setQuery("");await loadSocial();}
    catch(e){setError(e instanceof Error?e.message:"Friend request failed.");}
  };
  const respond=async(person:Person,action:"accept"|"decline")=>{
    try{await socialRequest(`/v1/social/friend-requests/${person.requestId}/${action}`,{method:"POST"});await loadSocial();}
    catch(e){setError(e instanceof Error?e.message:"Could not update friend request.");}
  };
  const openChat=async(person:Person)=>{
    try{
      const data=await socialRequest<{conversationId:string}>(`/v1/social/conversations`,{method:"POST",body:JSON.stringify({username:person.username})});
      const history=await socialRequest<{messages:Message[]}>(`/v1/social/conversations/${data.conversationId}/messages`);
      setActiveFriend(person);setConversationId(data.conversationId);setMessages(history.messages);
    }catch(e){setError(e instanceof Error?e.message:"Could not open conversation.");}
  };
  const sendMessage=async(e:FormEvent)=>{
    e.preventDefault();if(!draft.trim()||!conversationId)return;
    try{await socialRequest(`/v1/social/conversations/${conversationId}/messages`,{method:"POST",body:JSON.stringify({message:draft})});setDraft("");const history=await socialRequest<{messages:Message[]}>(`/v1/social/conversations/${conversationId}/messages`);setMessages(history.messages);}
    catch(e){setError(e instanceof Error?e.message:"Message could not be sent.");}
  };
  const savePins=async(next:Pin[])=>{
    try{await socialRequest("/v1/social/pins",{method:"PUT",body:JSON.stringify({pins:next.map(p=>({targetType:p.targetType,targetId:p.targetId}))})});await loadSocial();}
    catch(e){setError(e instanceof Error?e.message:"Could not save profile pins.");}
  };
  const connected=!!getSocialToken()&&account!=="";
  return <SettingSection>
    <div className="flex flex-col gap-4">
      <div className="rounded-[12px] border border-black/[0.08] bg-black/[0.02] p-4 dark:border-white/[0.08] dark:bg-white/[0.025]">
        <div className="mb-2 text-[14px] font-semibold text-text-primary">LYNE social account</div>
        <p className="mb-3 text-[12px] text-text-secondary">This separate LYNE account powers profile pins, friend requests, direct messages and synced My Wave controls. Your existing music-app login stays unchanged.</p>
        <label className="mb-1 block text-[11px] text-text-tertiary">LYNE API Worker URL</label>
        <input value={apiUrl} onChange={e=>setApiUrl(e.target.value)} placeholder="https://your-lyne-api.workers.dev" className="mb-3 h-9 w-full rounded-[8px] border border-black/10 bg-white/70 px-3 text-[12px] text-text-primary outline-none dark:border-white/10 dark:bg-white/[0.06]" />
        {connected ? <div className="flex items-center justify-between gap-3"><span className="text-[12px] text-text-primary">Connected as <b>{account}</b></span><button onClick={()=>{disconnectSocialAccount();setAccount("");setFriends([]);setIncoming([]);setOutgoing([]);setPins([]);setActiveFriend(null);setError("");}} className="rounded-[8px] border border-black/10 px-3 py-2 text-[11px] text-text-secondary dark:border-white/10">Disconnect</button></div> :
        <form onSubmit={connect} className="flex flex-col gap-2">
          <div className="flex gap-2"><input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Username" required className="h-9 min-w-0 flex-1 rounded-[8px] border border-black/10 bg-white/70 px-3 text-[12px] text-text-primary outline-none dark:border-white/10 dark:bg-white/[0.06]" />{register&&<input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" type="email" required className="h-9 min-w-0 flex-1 rounded-[8px] border border-black/10 bg-white/70 px-3 text-[12px] text-text-primary outline-none dark:border-white/10 dark:bg-white/[0.06]" />}</div>
          <input value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" type="password" minLength={register?10:1} required className="h-9 w-full rounded-[8px] border border-black/10 bg-white/70 px-3 text-[12px] text-text-primary outline-none dark:border-white/10 dark:bg-white/[0.06]" />
          <div className="flex items-center justify-between"><button type="button" onClick={()=>setRegister(v=>!v)} className="text-[11px] text-text-secondary underline">{register?"I already have an account":"Create a LYNE account"}</button><button disabled={busy} className="rounded-[8px] bg-text-primary px-4 py-2 text-[11px] font-semibold text-bg-canvas disabled:opacity-50">{busy?"Connecting…":register?"Create account":"Connect"}</button></div>
        </form>}
        {error&&<p className="mt-2 text-[11px] text-red-500">{error}</p>}
      </div>
      {connected&&<>
        <div className="rounded-[12px] border border-black/[0.08] p-4 dark:border-white/[0.08]">
          <div className="mb-3 text-[13px] font-semibold text-text-primary">Find friends</div>
          <input value={query} onChange={e=>void searchUsers(e.target.value)} placeholder="Search LYNE usernames…" className="h-9 w-full rounded-[8px] border border-black/10 bg-white/70 px-3 text-[12px] text-text-primary outline-none dark:border-white/10 dark:bg-white/[0.06]" />
          {results.map(person=><div key={person.id} data-lyne-person-row className="flex items-center justify-between rounded-[10px] border-b border-black/[0.05] px-2 py-2 text-[12px] dark:border-white/[0.06]"><span className="flex min-w-0 items-center gap-2"><PersonAvatar person={person}/><span className="truncate">{person.username}</span></span><span className="flex gap-3"><button onClick={()=>void requestFriend(person)} className="text-[11px] font-medium text-text-primary">Add friend</button><button onClick={()=>void savePins([...pins,{targetType:"user",targetId:person.id,position:pins.length}])} className="text-[11px] text-text-secondary">Pin</button></span></div>)}
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div><div className="mb-1 text-[11px] font-semibold text-text-secondary">Incoming requests ({incoming.length})</div>{incoming.map(p=><div key={p.requestId} data-lyne-person-row className="flex items-center justify-between gap-2 rounded-[9px] px-2 py-1.5 text-[11px]"><span className="flex min-w-0 items-center gap-2"><PersonAvatar person={p}/><span className="truncate">{p.username}</span></span><span className="flex gap-2"><button onClick={()=>void respond(p,"accept")}>Accept</button><button onClick={()=>void respond(p,"decline")}>Decline</button></span></div>)}</div>
            <div><div className="mb-1 text-[11px] font-semibold text-text-secondary">Sent requests ({outgoing.length})</div>{outgoing.map(p=><div key={p.requestId} data-lyne-person-row className="flex items-center gap-2 rounded-[9px] px-2 py-1.5 text-[11px]"><PersonAvatar person={p}/><span>{p.username}</span></div>)}</div>
          </div>
        </div>
        <div className="rounded-[12px] border border-black/[0.08] p-4 dark:border-white/[0.08]">
          <div className="mb-2 text-[13px] font-semibold text-text-primary">Friends and messages</div>
          {friends.length===0?<p className="text-[11px] text-text-tertiary">Your accepted friends will appear here.</p>:friends.map(p=><div key={p.id} data-lyne-person-row className="flex items-center justify-between rounded-[10px] border-b border-black/[0.05] px-2 py-2 text-[12px] dark:border-white/[0.06]"><span className="flex min-w-0 items-center gap-2"><PersonAvatar person={p}/><span className="truncate">{p.username}</span></span><button onClick={()=>void openChat(p)} className="text-[11px] font-medium">Message</button></div>)}
          {activeFriend&&<div className="mt-3 rounded-[9px] bg-black/[0.025] p-3 dark:bg-white/[0.035]"><div className="mb-2 text-[12px] font-semibold">{activeFriend.username}</div><div className="mb-3 flex max-h-[190px] flex-col gap-2 overflow-y-auto">{messages.map(m=><div key={m.id} className={m.senderUsername===account?"text-right":"text-left"}><span className="inline-block max-w-[85%] rounded-[9px] bg-white/80 px-3 py-2 text-[11px] dark:bg-white/[0.08]">{m.body}</span></div>)}</div><form onSubmit={sendMessage} className="flex gap-2"><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write a message…" className="h-9 min-w-0 flex-1 rounded-[8px] border border-black/10 bg-white/80 px-3 text-[12px] dark:border-white/10 dark:bg-white/[0.06]" /><button className="rounded-[8px] bg-text-primary px-3 text-[11px] font-semibold text-bg-canvas">Send</button></form></div>}
        </div>
        <div className="rounded-[12px] border border-black/[0.08] p-4 dark:border-white/[0.08]">
          <div className="mb-2 text-[13px] font-semibold text-text-primary">Profile pins</div>
          <p className="mb-2 text-[11px] text-text-tertiary">Pin up to 12 LYNE users or playlists to your public profile. User pins can be added from search; playlist pins use the playlist ID.</p>
          {pins.map((pin,i)=><div key={pin.targetType+pin.targetId} className="flex items-center justify-between border-b border-black/[0.05] py-2 text-[11px] dark:border-white/[0.06]"><span>{pin.targetType==="user"?"User":"Playlist"} · {pin.pinnedUsername||pin.targetId}</span><button onClick={()=>void savePins(pins.filter((_,index)=>index!==i))}>Remove</button></div>)}
          <div className="mt-3 flex gap-2"><input value={playlistId} onChange={e=>setPlaylistId(e.target.value)} placeholder="Playlist ID" className="h-9 min-w-0 flex-1 rounded-[8px] border border-black/10 bg-white/70 px-3 text-[12px] dark:border-white/10 dark:bg-white/[0.06]" /><button onClick={()=>{if(playlistId.trim()){void savePins([...pins,{targetType:"playlist",targetId:playlistId.trim(),position:pins.length}]);setPlaylistId("");}}} className="rounded-[8px] border border-black/10 px-3 text-[11px] dark:border-white/10">Pin playlist</button></div>
          {results.length>0&&<div className="mt-2">{results.map(person=><button key={person.id} onClick={()=>void savePins([...pins,{targetType:"user",targetId:person.id,position:pins.length}])} className="mr-2 mt-2 rounded-[8px] border border-black/10 px-2 py-1 text-[11px] dark:border-white/10">Pin {person.username}</button>)}</div>}
        </div>
      </>}
    </div>
  </SettingSection>;
}
