/* Generates a synthetic XER for load testing: node tests/generate-large-xer.js 25000 big.xer */
const N=+process.argv[2], out=process.argv[3];
const L=[];const fmt=d=>d.toISOString().slice(0,10)+' '+(d.getUTCHours()<10?'0':'')+d.getUTCHours()+':00';
L.push('ERMHDR\t23.12\t2026-03-02\tGen\tstress\tBIG\tUSD');
L.push('%T\tCALENDAR','%F\tclndr_id\tclndr_name\tday_hr_cnt\tweek_hr_cnt\tdefault_flag','%R\t10\tStd\t8\t40\tY');
L.push('%T\tPROJECT','%F\tproj_id\tproj_short_name\tlast_recalc_date\tplan_start_date\tplan_end_date\tclndr_id\tcritical_path_type\tcritical_drtn_hr_cnt','%R\t100\tBIG\t2026-03-02 08:00\t2026-01-05 08:00\t2029-07-03 17:00\t10\tCT_TotFloat\t0');
L.push('%T\tPROJWBS','%F\twbs_id\tproj_id\tparent_wbs_id\twbs_short_name\twbs_name\tseq_num\tproj_node_flag','%R\t1\t100\t\tBIG\tBig project\t1\tY');
const W=Math.ceil(N/50);for(let w=0;w<W;w++)L.push(`%R\t${2+w}\t100\t1\tW${w}\tArea ${w}\t${w}\tN`);
L.push('%T\tTASK','%F\ttask_id\tproj_id\twbs_id\tclndr_id\ttask_code\ttask_name\ttask_type\tstatus_code\ttarget_drtn_hr_cnt\tremain_drtn_hr_cnt\ttotal_float_hr_cnt\tfree_float_hr_cnt\tact_start_date\tact_end_date\trestart_date\treend_date\tearly_start_date\tearly_end_date\ttarget_start_date\ttarget_end_date\tdriving_path_flag');
const base=Date.UTC(2026,0,5,8);
for(let i=0;i<N;i++){const s=new Date(base+Math.floor(i/50)*864e5*3+(i%50)*864e5*2),e=new Date(+s+864e5*10);
L.push(`%R\t${1000+i}\t100\t${2+Math.floor(i/50)}\t10\tA${i}\tActivity number ${i}\tTT_Task\tTK_NotStart\t80\t80\t${(i%7)*8}\t0\t\t\t${fmt(s)}\t${fmt(e)}\t${fmt(s)}\t${fmt(e)}\t${fmt(s)}\t${fmt(e)}\t${i%7?'N':'Y'}`);}
L.push('%T\tTASKPRED','%F\ttask_pred_id\ttask_id\tpred_task_id\tproj_id\tpred_proj_id\tpred_type\tlag_hr_cnt');
let k=1;for(let i=1;i<N;i++){L.push(`%R\t${k++}\t${1000+i}\t${1000+i-1}\t100\t100\tPR_FS\t0`);if(i>50)L.push(`%R\t${k++}\t${1000+i}\t${1000+i-50}\t100\t100\tPR_FS\t0`);}
L.push('%E');require('fs').writeFileSync(out,L.join('\n'));
