"""NLLB-200 research-only CLI; never called by MobTranslate's public app.
Weights: CC-BY-NC-4.0. Not released for production deployment.
Only run for genuine non-commercial research after reviewing the model card.
"""
import argparse
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--acknowledge-noncommercial-research", action="store_true")
    p.add_argument("--model-directory", required=True)
    p.add_argument("--source", required=True)
    p.add_argument("--target", required=True)
    p.add_argument("text")
    args=p.parse_args()
    if not args.acknowledge_noncommercial_research:
        p.error("Research acknowledgement required")
    from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
    import torch
    tok=AutoTokenizer.from_pretrained(args.model_directory, src_lang=args.source, local_files_only=True)
    model=AutoModelForSeq2SeqLM.from_pretrained(args.model_directory, local_files_only=True).eval()
    x=tok(args.text,return_tensors="pt",truncation=False)
    if x["input_ids"].shape[-1]>512:
        p.error("Input too long")
    target=tok.convert_tokens_to_ids(args.target)
    if target==tok.unk_token_id:
        p.error("Unsupported language")
    with torch.inference_mode():
        y=model.generate(**x,forced_bos_token_id=target,max_new_tokens=512)
    print(tok.decode(y[0],skip_special_tokens=True))
if __name__=="__main__":
    main()
