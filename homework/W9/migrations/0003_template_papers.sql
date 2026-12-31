-- V3：六模板換上各自的專屬紙（版面 nodes 不變，只換紙）
UPDATE templates SET default_content = replace(default_content, '"background":"lined"', '"background":"diary-pink"') WHERE id = 'daily';
UPDATE templates SET default_content = replace(default_content, '"background":"grid"', '"background":"planner-lav"') WHERE id = 'weekly';
UPDATE templates SET default_content = replace(default_content, '"background":"floral"', '"background":"memory-floral"') WHERE id = 'monthly';
UPDATE templates SET default_content = replace(default_content, '"background":"blank"', '"background":"photo-cream"') WHERE id = 'photo';
UPDATE templates SET default_content = replace(default_content, '"background":"dot"', '"background":"travel-kraft"') WHERE id = 'travel';
UPDATE templates SET default_content = replace(default_content, '"background":"floral"', '"background":"party-star"') WHERE id = 'special';
