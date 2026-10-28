import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Empty, Pagination, Radio, Select, Space, Spin, Tag } from 'antd';
import { FilterOutlined } from '@ant-design/icons';
import { callFetchCategories, callFetchProducts } from '../../config/api';
import { ProductCard } from '../../components/client/ProductCard';
import styles from './ClientPages.module.scss';

export const Home: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [products, setProducts] = useState<IProduct[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const categoryIdParam = searchParams.get('categoryId');
  const nameParam = searchParams.get('name') || '';
  const sortParam = searchParams.get('sort') || '-createdAt';
  const currentParam = Number(searchParams.get('current')) || 1;
  const pageSize = 12;

  // Load categories on mount
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await callFetchCategories();
        if (res?.data) {
          setCategories(res.data);
        }
      } catch {
        // ignore
      }
    };
    fetchCats();
  }, []);

  // Fetch products whenever searchParams change
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const query: any = {
          current: currentParam,
          pageSize,
          sort: sortParam,
        };
        if (categoryIdParam) {
          query.categoryId = Number(categoryIdParam);
        }
        if (nameParam) {
          query.name = nameParam;
        }

        const res = await callFetchProducts(query);
        if (res?.data) {
          setProducts(res.data.result || []);
          setTotal(res.data.meta?.total || 0);
        }
      } catch {
        setProducts([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [categoryIdParam, nameParam, sortParam, currentParam]);

  const updateParam = (key: string, value?: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
      if (key !== 'current') {
        next.set('current', '1');
      }
      return next;
    });
  };

  const handleCategoryChange = (val?: number) => {
    updateParam('categoryId', val ? String(val) : undefined);
  };

  const handleSortChange = (val: string) => {
    updateParam('sort', val);
  };

  const handlePageChange = (page: number) => {
    updateParam('current', String(page));
  };

  return (
    <div className={`client-container ${styles.homeLayout}`}>
      {/* Sidebar: Categories filter */}
      <aside className={styles.homeSidebar}>
        <h3>
          <FilterOutlined style={{ marginRight: 8 }} />
          Danh mục sản phẩm
        </h3>
        <Radio.Group
          value={categoryIdParam ? Number(categoryIdParam) : undefined}
          onChange={(e) => handleCategoryChange(e.target.value)}
          style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          <Radio value={undefined}>Tất cả sản phẩm</Radio>
          {categories.map((c) => (
            <Radio key={c.id} value={c.id}>
              {c.name}
            </Radio>
          ))}
        </Radio.Group>
      </aside>

      {/* Main product area */}
      <section className={styles.homeContent}>
        <div className={styles.topBar}>
          <div>
            {nameParam && (
              <Tag
                closable
                onClose={() => updateParam('name', undefined)}
                color="blue"
              >
                Tìm kiếm: "{nameParam}"
              </Tag>
            )}
            <span style={{ color: '#8c8c8c', fontSize: 13 }}>
              Tìm thấy {total} sản phẩm
            </span>
          </div>

          <Space align="center">
            <span style={{ fontSize: 14 }}>Sắp xếp:</span>
            <Select
              value={sortParam}
              onChange={handleSortChange}
              style={{ width: 170 }}
              options={[
                { label: 'Mới nhất', value: '-createdAt' },
                { label: 'Giá: Thấp đến Cao', value: 'price' },
                { label: 'Giá: Cao đến Thấp', value: '-price' },
              ]}
            />
          </Space>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px 0' }}>
            <Spin size="large" />
          </div>
        ) : products.length === 0 ? (
          <Empty
            description="Không tìm thấy sản phẩm nào phù hợp"
            style={{ margin: '80px 0' }}
          />
        ) : (
          <>
            <div className={styles.productGrid}>
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>

            {total > pageSize && (
              <div className={styles.paginationWrapper}>
                <Pagination
                  current={currentParam}
                  pageSize={pageSize}
                  total={total}
                  showSizeChanger={false}
                  onChange={handlePageChange}
                />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};
