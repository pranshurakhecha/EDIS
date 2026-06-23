import os
import re

def list_files(startpath):
    inventory = []
    for root, dirs, files in os.walk(startpath):
        # Exclude directories
        if any(x in root for x in [".git", "node_modules", "dist", "__pycache__", ".agents"]):
            continue
        for f in files:
            path = os.path.join(root, f)
            rel_path = os.path.relpath(path, startpath)
            size = os.path.getsize(path)
            inventory.append((rel_path, size))
    return inventory

def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    print("Project Directory:", base_dir)
    
    files = list_files(base_dir)
    print(f"Total files found: {len(files)}")
    
    # Check imports
    imports_map = {}
    for rel_path, size in files:
        if not rel_path.endswith((".py", ".js", ".jsx")):
            continue
        abs_path = os.path.join(base_dir, rel_path)
        try:
            with open(abs_path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()
                
            # Find python imports
            if rel_path.endswith(".py"):
                # e.g., import X or from X import Y
                # extract basic names
                patt = re.findall(r"(?:import\s+(\w+)|from\s+(\w+)\s+import)", content)
                for p in patt:
                    imp_name = p[0] or p[1]
                    if imp_name:
                        imports_map.setdefault(imp_name, []).append(rel_path)
            # Find JS/JSX imports
            elif rel_path.endswith((".js", ".jsx")):
                patt = re.findall(r"import\s+.*?\s+from\s+['\"](.*?)['\"]", content)
                for p in patt:
                    # extract base name
                    name = os.path.basename(p)
                    if name:
                        imports_map.setdefault(name, []).append(rel_path)
        except Exception as e:
            pass
            
    print("\n--- FILE INVENTORY ---")
    for rel_path, size in sorted(files, key=lambda x: x[0]):
        # Analyze imports
        name = os.path.splitext(os.path.basename(rel_path))[0]
        imported_by = imports_map.get(name, [])
        # Also check with extensions if needed
        imported_by_ext = imports_map.get(os.path.basename(rel_path), [])
        all_importers = list(set(imported_by + imported_by_ext))
        
        status = "Active"
        if rel_path.startswith("src/"):
            # Check if this py is imported or run
            if len(all_importers) == 0 and name not in ["server", "aggregate_temporal", "train_model", "debug_catboost"]:
                status = "Orphaned (No imports found)"
        elif rel_path.startswith("frontend/src/pages/"):
            if name in ["ResourceCommand", "LiveAnalysis"]:
                status = "Orphaned (Not mounted)"
        elif rel_path.startswith("frontend/src/components/"):
            if "ResourceCommand" in rel_path:
                status = "Orphaned (Parent not active)"
                
        print(f"Path: {rel_path} | Size: {size} bytes | Status: {status} | Imported By: {all_importers}")

if __name__ == "__main__":
    main()
