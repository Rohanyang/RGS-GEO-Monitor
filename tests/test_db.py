import sqlite3
import tempfile
import unittest
from pathlib import Path

import db


class DatabaseTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        db.DB_PATH = Path(self.temp_dir.name) / "test.db"

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_project_prompt_and_observation_crud(self):
        db.init_db()
        projects = db.list_projects()
        self.assertEqual(len(projects), 1)
        project_id = projects[0]["id"]

        db.create_prompt(project_id, "Who makes precision dies?", "供应商筛选", "English", "高")
        prompts = db.list_prompts(project_id)
        self.assertEqual(len(prompts), 1)
        prompt_id = prompts[0]["id"]
        db.update_prompt(prompt_id, {"category": "采购决策", "priority": "高", "active": 0})
        updated_prompt = db.list_prompts(project_id)[0]
        self.assertEqual(updated_prompt["category"], "采购决策")
        self.assertEqual(updated_prompt["priority"], "高")
        self.assertEqual(updated_prompt["active"], 0)
        self.assertEqual(db.list_prompts(project_id, active_only=True), [])

        db.create_observation({
            "project_id": project_id,
            "prompt_id": prompts[0]["id"],
            "sampled_at": "2026-12-14T00:00:00+00:00",
            "platform": "ChatGPT",
            "model_version": "Search",
            "prompt": "Who makes precision dies?",
            "answer": "Example Brand https://example.com",
            "collection_method": "人工复制平台回答",
            "region": "US / English",
            "batch_name": "test-batch",
            "notes": "",
        })
        observations = db.list_observations(project_id)
        self.assertEqual(len(observations), 1)
        self.assertEqual(observations[0]["batch_name"], "test-batch")

        observation_id = observations[0]["id"]
        self.assertEqual(db.get_observation(observation_id)["platform"], "ChatGPT")
        db.save_observation_review(observation_id, {
            "brand_status": "准确提及", "factual_status": "核验准确",
            "competitor_context": "竞品被提及", "issue_type": "无明显问题",
            "reviewer": "QA", "notes": "Verified against supplied brand facts.",
        })
        review = db.get_observation_review(observation_id)
        self.assertEqual(review["brand_status"], "准确提及")
        self.assertEqual(review["reviewer"], "QA")
        self.assertEqual(len(db.list_observation_reviews(project_id)), 1)
        db.save_observation_review(observation_id, {"factual_status": "发现事实错误"})
        self.assertEqual(db.get_observation_review(observation_id)["factual_status"], "发现事实错误")
        db.delete_observation(observation_id)
        self.assertEqual(db.list_observations(project_id), [])
        self.assertIsNone(db.get_observation_review(observation_id))

    def test_migrates_original_prototype_schema(self):
        with sqlite3.connect(db.DB_PATH) as conn:
            conn.execute("""
                CREATE TABLE observations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    sampled_at TEXT NOT NULL,
                    brand TEXT NOT NULL,
                    aliases TEXT,
                    competitors TEXT,
                    platform TEXT NOT NULL,
                    model_version TEXT,
                    prompt TEXT NOT NULL,
                    answer TEXT NOT NULL,
                    collection_method TEXT NOT NULL,
                    region TEXT,
                    notes TEXT
                )
            """)
            conn.execute("""
                INSERT INTO observations
                (sampled_at, brand, aliases, competitors, platform, model_version,
                 prompt, answer, collection_method, region, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                "2026-12-13T00:00:00+00:00", "Legacy Brand", "Legacy Alias",
                "Competitor A", "Gemini", "test-model", "prompt", "answer",
                "manual", "US", ""
            ))
        db.init_db()
        project = db.list_projects()[0]
        self.assertEqual(project["name"], "Legacy Brand")
        self.assertEqual(project["aliases"], "Legacy Alias")
        observations = db.list_observations(project["id"])
        self.assertEqual(len(observations), 1)
        self.assertEqual(observations[0]["platform"], "Gemini")


if __name__ == "__main__":
    unittest.main()
