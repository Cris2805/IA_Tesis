"""Divide dataset en train/val/test"""
import json

with open('./datos/completo/dataset_limpio.json', 'r', encoding='utf-8') as f:
    datos = json.load(f)

# 70% train, 15% val, 15% test
n = len(datos)
train_end = int(n * 0.7)
val_end = int(n * 0.85)

train = datos[:train_end]
val = datos[train_end:val_end]
test = datos[val_end:]

with open('./datos/completo/train.json', 'w', encoding='utf-8') as f:
    json.dump(train, f, indent=2, ensure_ascii=False)

with open('./datos/completo/val.json', 'w', encoding='utf-8') as f:
    json.dump(val, f, indent=2, ensure_ascii=False)

with open('./datos/completo/test.json', 'w', encoding='utf-8') as f:
    json.dump(test, f, indent=2, ensure_ascii=False)

print(f"Train: {len(train)} | Val: {len(val)} | Test: {len(test)}")
