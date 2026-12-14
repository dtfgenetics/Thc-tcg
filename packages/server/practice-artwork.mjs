// Local review-art bridge. Never infer a gameplay definition or approval from an image.
import {createHash} from 'node:crypto';
import {artworkMetadata} from '../catalog/artwork.mjs';
import {approvedPlaytestOverlay} from '../catalog/approved-playtest.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
/** Return only byte-verified, mapped runtime art. Missing files are normal; mismatches fail closed.
 * readAsset returns Buffer or null for absent file. The host is responsible for path confinement.
 * No new release approval, metadata mutation or card activation occurs.
 */
export function buildReviewArtwork({manifest,baseCards,roster,approval,runtimeCards,readAsset}){
 const overlay=approvedPlaytestOverlay(approval,artworkMetadata(manifest,baseCards,roster),baseCards);
 const sources=new Map([...manifest.artwork,...(manifest.supportArtwork??[])].map(e=>[e.path,e]));
 const result=new Map();
 for(const c of runtimeCards){
  if(!['prototype','released'].includes(c.status))continue;
  const entry=overlay.data.lookup[c.id];if(!entry)continue;
  if(!/^[SENP][0-9]+$/.test(c.id)||entry.collectorId!==(c.collectorId??null)||(entry.category??'Strain')!==c.type)throw Error('REVIEW_ART_IDENTITY');
  const record=sources.get(entry.path);
  if(!record||record.status!=='review_only')throw Error('REVIEW_ART_IDENTITY');
  const bytes=readAsset(entry.path);if(bytes===null)continue;
  if(!Buffer.isBuffer(bytes)||bytes.length<12||bytes.length>10*1024*1024||bytes.subarray(0,4).toString()!=='RIFF'||bytes.subarray(8,12).toString()!=='WEBP'||sha(bytes)!==record.sha256)throw Error('REVIEW_ART_CHECKSUM');
  result.set(c.id,{url:'/card-art/'+c.id+'.webp',bytes});
 }
 return result;
}
